import dotenv from "dotenv";
import express, { ErrorRequestHandler, NextFunction, Request, Response } from "express";
import path from "path";
import { Pool } from "pg";
import {
    createAuthRouter,
    createAuthenticationMiddleware,
    createOptionalAuthenticationMiddleware,
    requireAdminRole,
} from "./auth";
import { runMigrations } from "./migrations";
import {
    parseOrderInput,
    parseProductFilters,
    parseProductId,
    parseMultiOrderInput,
    parseProductInput,
    parseAdminProductInput,
    parseOrderStatusInput,
} from "./validation";
import type { OrderItemInput } from "./validation";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const poolConfig = process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
    };

const pool = new Pool(poolConfig);
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const rootPath = process.env.STATIC_PATH || path.resolve(__dirname, "../..");
const authenticate = createAuthenticationMiddleware(pool);
const authenticateOrderSession = createOptionalAuthenticationMiddleware(pool);

interface OrderHeaderRow {
    id_pedido: number;
    email: string;
    total: string;
    created_at: Date;
}

interface OrderDetailRow {
    id_detalle: number;
    id_producto: number;
    cantidad: number;
    precio_unitario: string;
}

interface CreatedOrder extends OrderHeaderRow {
    items: OrderDetailRow[];
}

type CreateOrderResult =
    | { status: 201; order: CreatedOrder }
    | { status: 404; error: string; productId: number }
    | {
        status: 409;
        error: string;
        productId: number;
        productName: string;
        availableStock: number;
        requestedQuantity: number;
    };

function withAuthenticatedEmail(value: unknown, email: string | undefined): unknown {
    if (!email || typeof value !== "object" || value === null || Array.isArray(value)) {
        return value;
    }
    return { ...value, email };
}

function isForeignKeyViolation(error: unknown): boolean {
    return typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23503";
}

async function createOrder(
    email: string,
    items: OrderItemInput[],
    userId: number | null
): Promise<CreateOrderResult> {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        const productIds = items.map((item) => item.productId);
        const quantities = items.map((item) => item.quantity);
        const productResult = await client.query(
            `SELECT id_producto, nombre, precio, stock
             FROM productos
             WHERE id_producto = ANY($1::integer[])
             ORDER BY id_producto
             FOR UPDATE`,
            [productIds]
        );
        const productsById = new Map(
            productResult.rows.map((product) => [product.id_producto, product])
        );

        for (const item of items) {
            const product = productsById.get(item.productId);
            if (!product) {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return {
                    status: 404,
                    error: "Uno de los productos solicitados no existe.",
                    productId: item.productId,
                };
            }
        }

        for (const item of items) {
            const product = productsById.get(item.productId);
            if (product && product.stock < item.quantity) {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return {
                    status: 409,
                    error: "No hay stock suficiente para el producto solicitado.",
                    productId: item.productId,
                    productName: product.nombre,
                    availableStock: product.stock,
                    requestedQuantity: item.quantity,
                };
            }
        }

        const totalResult = await client.query<{ total: string }>(
            `SELECT COALESCE(SUM(product.precio * requested.cantidad), 0)::numeric(30, 2) AS total
             FROM unnest($1::integer[], $2::integer[]) AS requested(id_producto, cantidad)
             JOIN productos AS product ON product.id_producto = requested.id_producto`,
            [productIds, quantities]
        );
        const total = totalResult.rows[0];
        if (!total) {
            throw new Error("No se pudo calcular el total del pedido.");
        }
        const headerResult = await client.query<OrderHeaderRow>(
            `INSERT INTO pedidos (email, total, usuario_id)
             VALUES ($1, $2, $3)
             RETURNING id_pedido, email, total, created_at`,
            [email, total.total, userId]
        );
        const header = headerResult.rows[0];
        if (!header) {
            throw new Error("No se recibió el encabezado del pedido creado.");
        }

        await client.query(
            `INSERT INTO pedido_detalle (id_pedido, id_producto, cantidad, precio_unitario)
             SELECT $1, requested.id_producto, requested.cantidad, product.precio
             FROM unnest($2::integer[], $3::integer[]) AS requested(id_producto, cantidad)
             JOIN productos AS product ON product.id_producto = requested.id_producto
             ORDER BY requested.id_producto`,
            [header.id_pedido, productIds, quantities]
        );
        const stockResult = await client.query(
            `UPDATE productos AS product
             SET stock = product.stock - requested.cantidad
             FROM unnest($1::integer[], $2::integer[]) AS requested(id_producto, cantidad)
             WHERE product.id_producto = requested.id_producto`,
            [productIds, quantities]
        );
        if (stockResult.rowCount !== items.length) {
            throw new Error("No se pudo actualizar el stock de todos los productos.");
        }

        const detailResult = await client.query<OrderDetailRow>(
            `SELECT id_detalle, id_producto, cantidad, precio_unitario
             FROM pedido_detalle
             WHERE id_pedido = $1
             ORDER BY id_producto`,
            [header.id_pedido]
        );
        await client.query("COMMIT");
        transactionStarted = false;

        return {
            status: 201,
            order: { ...header, items: detailResult.rows },
        };
    } catch (error) {
        if (transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Error al revertir la creación del pedido:", rollbackError);
            }
        }
        throw error;
    } finally {
        client.release();
    }
}

app.use(express.json());
app.use(express.static(rootPath));
app.use("/auth", createAuthRouter(pool));

app.get("/health", async (_req: Request, res: Response): Promise<void> => {
    try {
        await pool.query("SELECT 1");
        res.status(200).json({ status: "ok", database: "connected" });
    } catch {
        console.error("Health check failed: PostgreSQL is unavailable.");
        res.status(503).json({ status: "error", database: "unavailable" });
    }
});

app.get(/^\/admin(?:\/.*)?$/, (req: Request, res: Response, next: NextFunction): void => {
    if (req.get("accept")?.includes("text/html")) {
        res.sendFile(path.join(rootPath, "index.html"));
        return;
    }
    next();
});

const adminRouter = express.Router();
adminRouter.use(authenticate, requireAdminRole);

adminRouter.post("/productos", async (req: Request, res: Response): Promise<void> => {
    const product = parseAdminProductInput(req.body);
    if (!product) {
        res.status(400).json({ error: "Los datos del producto no son válidos." });
        return;
    }

    try {
        const result = await pool.query(
            `INSERT INTO productos (nombre, precio, stock, categoria, descripcion, imagen_url)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id_producto, nombre, precio, stock, categoria, descripcion, imagen_url`,
            [
                product.nombre,
                product.precio,
                product.stock,
                product.categoria,
                product.descripcion,
                product.imagen_url,
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Error en POST /admin/productos:", error);
        res.status(500).json({ error: "No fue posible crear el producto." });
    }
});

adminRouter.put("/productos/:id", async (req: Request, res: Response): Promise<void> => {
    const id = parseProductId(req.params.id);
    const product = parseAdminProductInput(req.body);
    if (id === null || !product) {
        res.status(400).json({ error: "El ID o los datos del producto no son válidos." });
        return;
    }

    try {
        const result = await pool.query(
            `UPDATE productos
             SET nombre = $1,
                 precio = $2,
                 stock = $3,
                 categoria = $4,
                 descripcion = $5,
                 imagen_url = $6
             WHERE id_producto = $7
             RETURNING id_producto, nombre, precio, stock, categoria, descripcion, imagen_url`,
            [
                product.nombre,
                product.precio,
                product.stock,
                product.categoria,
                product.descripcion,
                product.imagen_url,
                id,
            ]
        );
        if (result.rowCount === 0) {
            res.status(404).json({ error: "El producto no existe." });
            return;
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Error en PUT /admin/productos/:id:", error);
        res.status(500).json({ error: "No fue posible actualizar el producto." });
    }
});

adminRouter.delete("/productos/:id", async (req: Request, res: Response): Promise<void> => {
    const id = parseProductId(req.params.id);
    if (id === null) {
        res.status(400).json({ error: "El ID del producto no es válido." });
        return;
    }

    try {
        const result = await pool.query(
            "DELETE FROM productos WHERE id_producto = $1 RETURNING id_producto",
            [id]
        );
        if (result.rowCount === 0) {
            res.status(404).json({ error: "El producto no existe." });
            return;
        }
        res.status(204).end();
    } catch (error) {
        if (isForeignKeyViolation(error)) {
            res.status(409).json({
                error: "El producto tiene historial de pedidos y no se puede eliminar.",
            });
            return;
        }
        console.error("Error en DELETE /admin/productos/:id:", error);
        res.status(500).json({ error: "No fue posible eliminar el producto." });
    }
});

adminRouter.get("/pedidos", async (_req: Request, res: Response): Promise<void> => {
    try {
        const result = await pool.query(
            `SELECT order_header.id_pedido,
                    order_header.email,
                    order_header.total,
                    order_header.created_at,
                    order_header.estado,
                    json_build_object(
                        'id', customer.id,
                        'nombre', customer.nombre,
                        'email', order_header.email,
                        'tipo', CASE WHEN customer.id IS NULL THEN 'invitado' ELSE 'cuenta' END
                    ) AS cliente,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'id_detalle', order_line.id_detalle,
                                'id_producto', order_line.id_producto,
                                'nombre', product.nombre,
                                'cantidad', order_line.cantidad,
                                'precio_unitario', order_line.precio_unitario
                            ) ORDER BY order_line.id_detalle
                        ) FILTER (WHERE order_line.id_detalle IS NOT NULL),
                        '[]'::json
                    ) AS items
             FROM pedidos AS order_header
             LEFT JOIN usuarios AS customer
                ON customer.id = order_header.usuario_id
             LEFT JOIN pedido_detalle AS order_line
                ON order_line.id_pedido = order_header.id_pedido
             LEFT JOIN productos AS product
                ON product.id_producto = order_line.id_producto
             GROUP BY order_header.id_pedido, customer.id
             ORDER BY order_header.created_at DESC, order_header.id_pedido DESC`
        );
        res.json({ orders: result.rows });
    } catch (error) {
        console.error("Error en GET /admin/pedidos:", error);
        res.status(500).json({ error: "No fue posible obtener los pedidos." });
    }
});

adminRouter.patch("/pedidos/:id/estado", async (req: Request, res: Response): Promise<void> => {
    const id = parseProductId(req.params.id);
    const estado = parseOrderStatusInput(req.body);
    if (id === null || !estado) {
        res.status(400).json({
            error: "El ID o el estado no son válidos. Estados permitidos: confirmado, enviado, entregado y cancelado.",
        });
        return;
    }

    try {
        const result = await pool.query<{ id_pedido: number; estado: string }>(
            `UPDATE pedidos
             SET estado = $1
             WHERE id_pedido = $2
             RETURNING id_pedido, estado`,
            [estado, id]
        );
        if (result.rowCount === 0) {
            res.status(404).json({ error: "El pedido no existe." });
            return;
        }
        res.json({ order: result.rows[0] });
    } catch (error) {
        console.error("Error en PATCH /admin/pedidos/:id/estado:", error);
        res.status(500).json({ error: "No fue posible actualizar el estado del pedido." });
    }
});

app.use("/admin", adminRouter);

app.get("/productos", async (req: Request, res: Response): Promise<void> => {
    const filters = parseProductFilters(req.query);
    if (!filters) {
        res.status(400).json({ error: "Los filtros de productos no son válidos." });
        return;
    }

    try {
        const result = await pool.query(
            `SELECT id_producto, nombre, precio, stock, categoria, descripcion, imagen_url
             FROM productos
             WHERE ($1::text IS NULL OR nombre ILIKE '%' || $1 || '%' ESCAPE E'\\\\')
               AND ($2::text IS NULL OR categoria = $2)
               AND ($3::numeric IS NULL OR precio >= $3)
               AND ($4::numeric IS NULL OR precio <= $4)
               AND (
                    $5::boolean IS NULL
                    OR ($5 AND stock > 0)
                    OR (NOT $5 AND stock = 0)
               )
             ORDER BY
                CASE WHEN $6::text = 'precio-asc' THEN precio END ASC,
                CASE WHEN $6::text = 'precio-desc' THEN precio END DESC,
                CASE WHEN $6::text = 'nombre' THEN nombre END ASC,
                CASE WHEN $6::text IS NULL THEN id_producto END ASC,
                id_producto ASC`,
            [
                filters.q?.replace(/[\\%_]/g, "\\$&") ?? null,
                filters.categoria,
                filters.precioMin,
                filters.precioMax,
                filters.conStock,
                filters.orden,
            ]
        );
        res.json(result.rows);
    } catch (error) {
        console.error("Error en GET /productos:", error);
        res.status(500).json({ error: "No fue posible obtener los productos." });
    }
});

app.get("/productos/:id", async (req: Request, res: Response): Promise<void> => {
    const id = parseProductId(req.params.id);
    if (id === null) {
        res.status(400).json({ error: "El ID del producto no es válido." });
        return;
    }

    try {
        const result = await pool.query(
            `SELECT id_producto, nombre, precio, stock, categoria, descripcion, imagen_url
             FROM productos
             WHERE id_producto = $1`,
            [id]
        );
        if (result.rowCount === 0) {
            res.status(404).json({ error: "El producto no existe." });
            return;
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Error en GET /productos/:id:", error);
        res.status(500).json({ error: "No fue posible obtener el producto." });
    }
});

app.post(
    "/productos",
    authenticate,
    requireAdminRole,
    async (req: Request, res: Response): Promise<void> => {
        const product = parseProductInput(req.body);
        if (!product) {
            res.status(400).json({
                error: "Se requiere un nombre, un precio mayor que cero y un stock entero no negativo.",
            });
            return;
        }

        try {
            const result = await pool.query(
                `INSERT INTO productos (nombre, precio, stock)
                 VALUES ($1, $2, $3)
                 RETURNING id_producto, nombre, precio, stock, categoria, descripcion, imagen_url`,
                [product.nombre, product.precio, product.stock]
            );
            res.status(201).json(result.rows[0]);
        } catch (error) {
            console.error("Error en POST /productos:", error);
            res.status(500).json({ error: "No fue posible crear el producto." });
        }
    }
);

app.post(
    "/pedidos",
    authenticateOrderSession,
    async (req: Request, res: Response): Promise<void> => {
        const order = parseMultiOrderInput(
            withAuthenticatedEmail(req.body, req.authenticatedUser?.email)
        );
        if (!order) {
            res.status(400).json({ error: "Correo y lista de productos deben ser válidos." });
            return;
        }

        try {
            const result = await createOrder(
                req.authenticatedUser?.email ?? order.email,
                order.items,
                req.authenticatedUser?.id ?? null
            );
            if (result.status === 404) {
                res.status(404).json({ error: result.error, productId: result.productId });
                return;
            }
            if (result.status === 409) {
                res.status(409).json({
                    error: result.error,
                    product: { id_producto: result.productId, nombre: result.productName },
                    stockDisponible: result.availableStock,
                    cantidadSolicitada: result.requestedQuantity,
                });
                return;
            }

            res.status(201).json({
                message: "Pedido creado correctamente.",
                order: result.order,
            });
        } catch (error) {
            console.error("Error en POST /pedidos:", error);
            res.status(500).json({ error: "No fue posible crear el pedido." });
        }
    }
);

app.post(
    "/pedido",
    authenticateOrderSession,
    async (req: Request, res: Response): Promise<void> => {
        const order = parseOrderInput(
            withAuthenticatedEmail(req.body, req.authenticatedUser?.email)
        );
        if (!order) {
            res.status(400).json({ error: "Correo, producto y cantidad deben ser válidos." });
            return;
        }

        try {
            const result = await createOrder(
                order.email,
                [{ productId: order.productId, quantity: order.quantity }],
                req.authenticatedUser?.id ?? null
            );
            if (result.status === 404) {
                res.status(404).json({ error: "El producto seleccionado no existe." });
                return;
            }
            if (result.status === 409) {
                res.status(409).json({ error: "No hay stock suficiente para esa cantidad." });
                return;
            }

            const detail = result.order.items[0];
            if (!detail) {
                throw new Error("El pedido creado no contiene su detalle.");
            }

            res.status(201).json({
                message: "Pedido creado correctamente.",
                order: {
                    id_pedido: result.order.id_pedido,
                    email: result.order.email,
                    id_producto: detail.id_producto,
                    cantidad: detail.cantidad,
                    precio_unitario: detail.precio_unitario,
                    created_at: result.order.created_at,
                },
            });
        } catch (error) {
            console.error("Error en POST /pedido:", error);
            res.status(500).json({ error: "No fue posible crear el pedido." });
        }
    }
);

app.get(
    "/mis-pedidos",
    (req: Request, res: Response, next: NextFunction): void => {
        if (req.get("accept")?.includes("text/html")) {
            res.sendFile(path.join(rootPath, "index.html"));
            return;
        }
        next();
    },
    authenticate,
    async (req: Request, res: Response): Promise<void> => {
        const user = req.authenticatedUser;
        if (!user) {
            res.status(401).json({ error: "Autenticación requerida." });
            return;
        }

        try {
            const result = await pool.query(
                `SELECT order_header.id_pedido,
                        order_header.created_at,
                        order_header.estado,
                        order_header.total,
                        COALESCE(
                            json_agg(
                                json_build_object(
                                    'id_detalle', order_line.id_detalle,
                                    'id_producto', order_line.id_producto,
                                    'nombre', COALESCE(product.nombre, 'Producto eliminado'),
                                    'cantidad', order_line.cantidad,
                                    'precio_unitario', order_line.precio_unitario
                                ) ORDER BY order_line.id_detalle
                            ) FILTER (WHERE order_line.id_detalle IS NOT NULL),
                            '[]'::json
                        ) AS items
                 FROM pedidos AS order_header
                 LEFT JOIN pedido_detalle AS order_line
                    ON order_line.id_pedido = order_header.id_pedido
                 LEFT JOIN productos AS product
                    ON product.id_producto = order_line.id_producto
                 WHERE order_header.usuario_id = $1
                 GROUP BY order_header.id_pedido
                 ORDER BY order_header.created_at DESC, order_header.id_pedido DESC`,
                [user.id]
            );
            res.json({ orders: result.rows });
        } catch (error) {
            console.error("Error en GET /mis-pedidos:", error);
            res.status(500).json({ error: "No fue posible obtener tus pedidos." });
        }
    }
);

app.use((req: Request, res: Response, next: NextFunction): void => {
    const apiRoutes = ["/auth", "/admin", "/productos", "/pedidos", "/pedido", "/mis-pedidos"];
    const isApiRoute =
        req.path === "/api" ||
        req.path.startsWith("/api/") ||
        apiRoutes.some((route) => req.path === route || req.path.startsWith(`${route}/`));
    if (!isApiRoute) {
        next();
        return;
    }

    res.status(404).json({ error: "La ruta solicitada no existe." });
});

app.get(/.*/, (_req: Request, res: Response): void => {
    res.sendFile(path.join(rootPath, "index.html"));
});

const handleErrors: ErrorRequestHandler = (error, _req, res, _next): void => {
    if (
        typeof error === "object" &&
        error !== null &&
        "type" in error &&
        error.type === "entity.parse.failed"
    ) {
        res.status(400).json({ error: "El cuerpo JSON no es válido." });
        return;
    }

    console.error("Error no controlado en el servidor:", error);
    res.status(500).json({ error: "Ocurrió un error interno." });
};

app.use(handleErrors);

async function startServer(): Promise<void> {
    await runMigrations(pool);
    app.listen(PORT, "0.0.0.0", (): void => {
        console.log(`Servidor ejecutándose en el puerto ${PORT}`);
    });
}

void startServer().catch((error: unknown) => {
    console.error("No fue posible iniciar el servidor:", error);
    void pool.end();
    process.exitCode = 1;
});

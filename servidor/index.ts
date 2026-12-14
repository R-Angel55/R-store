import dotenv from "dotenv";
import express, { ErrorRequestHandler, Request, Response } from "express";
import path from "path";
import { Pool, PoolClient } from "pg";
import {
    parseOrderInput,
    parseProductFilters,
    parseProductId,
    parseProductInput,
} from "./validation";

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

app.use(express.json());
app.use(express.static(rootPath));

app.get("/", (_req: Request, res: Response): void => {
    res.sendFile(path.join(rootPath, "index.html"));
});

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
             WHERE ($1::text IS NULL OR nombre ILIKE '%' || $1 || '%')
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
                filters.q,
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

app.post("/productos", async (req: Request, res: Response): Promise<void> => {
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
});

app.post("/pedido", async (req: Request, res: Response): Promise<void> => {
    const order = parseOrderInput(req.body);
    if (!order) {
        res.status(400).json({ error: "Correo, producto y cantidad deben ser válidos." });
        return;
    }

    let client: PoolClient | undefined;
    try {
        client = await pool.connect();
        await client.query("BEGIN");
        const productResult = await client.query(
            "SELECT id_producto, nombre, precio, stock FROM productos WHERE id_producto = $1 FOR UPDATE",
            [order.productId]
        );

        if (productResult.rowCount === 0) {
            await client.query("ROLLBACK");
            res.status(404).json({ error: "El producto seleccionado no existe." });
            return;
        }

        const product = productResult.rows[0];
        if (product.stock < order.quantity) {
            await client.query("ROLLBACK");
            res.status(409).json({ error: "No hay stock suficiente para esa cantidad." });
            return;
        }

        const orderResult = await client.query(
            `INSERT INTO pedidos (email, id_producto, cantidad, precio_unitario)
             VALUES ($1, $2, $3, $4)
             RETURNING id_pedido, email, id_producto, cantidad, precio_unitario, created_at`,
            [order.email, order.productId, order.quantity, product.precio]
        );
        await client.query(
            "UPDATE productos SET stock = stock - $1 WHERE id_producto = $2",
            [order.quantity, order.productId]
        );
        await client.query("COMMIT");

        res.status(201).json({
            message: "Pedido creado correctamente.",
            order: orderResult.rows[0],
        });
    } catch (error) {
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Error al revertir POST /pedido:", rollbackError);
            }
        }
        console.error("Error en POST /pedido:", error);
        res.status(500).json({ error: "No fue posible crear el pedido." });
    } finally {
        client?.release();
    }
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

app.listen(PORT, "0.0.0.0", (): void => {
    console.log(`Servidor ejecutándose en el puerto ${PORT}`);
});

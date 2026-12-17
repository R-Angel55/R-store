export interface ProductInput {
    nombre: string;
    precio: number;
    stock: number;
}

export interface AdminProductInput extends ProductInput {
    categoria: string;
    descripcion: string;
    imagen_url: string;
}

export type OrderStatus = "confirmado" | "enviado" | "entregado" | "cancelado";

export interface OrderInput {
    email: string;
    productId: number;
    quantity: number;
}

export interface OrderItemInput {
    productId: number;
    quantity: number;
}

export interface MultiOrderInput {
    email: string;
    items: OrderItemInput[];
}

export interface RegisterInput {
    nombre: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export type ProductSortOrder = "precio-asc" | "precio-desc" | "nombre";

function isProductSortOrder(value: string): value is ProductSortOrder {
    return value === "precio-asc" || value === "precio-desc" || value === "nombre";
}

export interface ProductFilters {
    q: string | null;
    categoria: string | null;
    precioMin: number | null;
    precioMax: number | null;
    conStock: boolean | null;
    orden: ProductSortOrder | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOptionalText(
    query: Record<string, unknown>,
    key: string,
    maxLength: number,
): string | null | undefined {
    const value = query[key];
    if (value === undefined) {
        return null;
    }
    if (typeof value !== "string") {
        return undefined;
    }

    const text = value.trim();
    if (!text) {
        return null;
    }
    return text.length <= maxLength ? text : undefined;
}

function parseOptionalPrice(
    query: Record<string, unknown>,
    key: string,
): number | null | undefined {
    const value = query[key];
    if (value === undefined) {
        return null;
    }
    if (
        typeof value !== "string" ||
        !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value.trim())
    ) {
        return undefined;
    }

    const price = Number(value);
    return Number.isFinite(price) && price <= 99_999_999.99 ? price : undefined;
}

export function parseProductFilters(query: unknown): ProductFilters | null {
    if (!isRecord(query)) {
        return null;
    }

    const allowedKeys = ["q", "categoria", "precioMin", "precioMax", "conStock", "orden"];
    if (Object.keys(query).some((key) => !allowedKeys.includes(key))) {
        return null;
    }

    const q = parseOptionalText(query, "q", 100);
    const categoria = parseOptionalText(query, "categoria", 80);
    const precioMin = parseOptionalPrice(query, "precioMin");
    const precioMax = parseOptionalPrice(query, "precioMax");
    const rawStock = query.conStock;
    const conStock =
        rawStock === undefined ? null
            : rawStock === "true" ? true
                : rawStock === "false" ? false
                    : undefined;
    const rawOrder = parseOptionalText(query, "orden", 20);
    const orden = rawOrder === null
        ? null
        : rawOrder !== undefined && isProductSortOrder(rawOrder)
            ? rawOrder
            : undefined;

    if (
        q === undefined ||
        categoria === undefined ||
        precioMin === undefined ||
        precioMax === undefined ||
        conStock === undefined ||
        orden === undefined ||
        (precioMin !== null && precioMax !== null && precioMin > precioMax)
    ) {
        return null;
    }

    return { q, categoria, precioMin, precioMax, conStock, orden };
}

export function parseProductId(value: unknown): number | null {
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
        return null;
    }
    const id = Number(value);
    return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : null;
}

export function parseProductInput(value: unknown): ProductInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const nombre = typeof value.nombre === "string" ? value.nombre.trim() : "";
    const { precio, stock } = value;
    if (
        !nombre ||
        nombre.length > 100 ||
        typeof precio !== "number" ||
        !Number.isFinite(precio) ||
        Math.round(precio * 100) <= 0 ||
        precio > 99_999_999.99 ||
        typeof stock !== "number" ||
        !Number.isInteger(stock) ||
        stock < 0 ||
        stock > 2_147_483_647
    ) {
        return null;
    }

    return { nombre, precio, stock };
}

function isValidProductImageUrl(value: string): boolean {
    if (!value) {
        return true;
    }
    if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
        return true;
    }

    try {
        const url = new URL(value);
        return (
            (url.protocol === "http:" || url.protocol === "https:") &&
            Boolean(url.hostname) &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
}

export function parseAdminProductInput(value: unknown): AdminProductInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const product = parseProductInput(value);
    const categoria = typeof value.categoria === "string" ? value.categoria.trim() : "";
    const descripcion = typeof value.descripcion === "string" ? value.descripcion.trim() : null;
    const imagenUrl = typeof value.imagen_url === "string" ? value.imagen_url.trim() : null;
    if (
        !product ||
        !categoria ||
        categoria.length > 80 ||
        descripcion === null ||
        descripcion.length > 10_000 ||
        imagenUrl === null ||
        imagenUrl.length > 2_048 ||
        !isValidProductImageUrl(imagenUrl)
    ) {
        return null;
    }

    return {
        ...product,
        categoria,
        descripcion,
        imagen_url: imagenUrl,
    };
}

const ORDER_STATUSES: readonly OrderStatus[] = [
    "confirmado",
    "enviado",
    "entregado",
    "cancelado",
];

export function parseOrderStatusInput(value: unknown): OrderStatus | null {
    if (!isRecord(value) || typeof value.estado !== "string") {
        return null;
    }
    return ORDER_STATUSES.find((status) => status === value.estado) ?? null;
}

function parseOrderEmail(value: unknown): string | null {
    if (
        typeof value !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
        value.trim().length > 254
    ) {
        return null;
    }
    return value.trim();
}

function parseAuthPassword(value: unknown): string | null {
    if (typeof value !== "string") {
        return null;
    }

    const length = Array.from(value).length;
    return length >= 8 && length <= 128 ? value : null;
}

export function parseRegisterInput(value: unknown): RegisterInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const nombre = typeof value.nombre === "string" ? value.nombre.trim() : "";
    const email = parseOrderEmail(value.email)?.toLowerCase() ?? null;
    const password = parseAuthPassword(value.password);
    if (!nombre || nombre.length > 100 || !email || !password) {
        return null;
    }

    return { nombre, email, password };
}

export function parseLoginInput(value: unknown): LoginInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const email = parseOrderEmail(value.email)?.toLowerCase() ?? null;
    const password = parseAuthPassword(value.password);
    return email && password ? { email, password } : null;
}

function parseOrderItem(value: unknown): OrderItemInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const { productId, quantity } = value;
    if (
        typeof productId !== "number" ||
        !Number.isInteger(productId) ||
        productId <= 0 ||
        productId > 2_147_483_647 ||
        typeof quantity !== "number" ||
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        quantity > 2_147_483_647
    ) {
        return null;
    }

    return { productId, quantity };
}

export function parseOrderInput(value: unknown): OrderInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const email = parseOrderEmail(value.email);
    const item = parseOrderItem(value);
    return email && item ? { email, ...item } : null;
}

export function parseMultiOrderInput(value: unknown): MultiOrderInput | null {
    if (!isRecord(value) || !Array.isArray(value.items) || value.items.length === 0) {
        return null;
    }

    const email = parseOrderEmail(value.email);
    if (!email) {
        return null;
    }

    const quantities = new Map<number, number>();
    for (const rawItem of value.items) {
        const item = parseOrderItem(rawItem);
        if (!item) {
            return null;
        }

        const combinedQuantity = (quantities.get(item.productId) || 0) + item.quantity;
        if (combinedQuantity > 2_147_483_647) {
            return null;
        }
        quantities.set(item.productId, combinedQuantity);
    }

    const items = Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }))
        .sort((left, right) => left.productId - right.productId);
    return { email, items };
}

export interface ProductInput {
    nombre: string;
    precio: number;
    stock: number;
}

export interface OrderInput {
    email: string;
    productId: number;
    quantity: number;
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

export function parseOrderInput(value: unknown): OrderInput | null {
    if (!isRecord(value)) {
        return null;
    }

    const email = typeof value.email === "string" ? value.email.trim() : "";
    const { productId, quantity } = value;
    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        email.length > 254 ||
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

    return { email, productId, quantity };
}

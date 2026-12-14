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

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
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

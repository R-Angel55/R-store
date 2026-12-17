const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
    parseOrderInput,
    parseProductFilters,
    parseProductId,
    parseProductInput,
    parseAdminProductInput,
    parseMultiOrderInput,
    parseOrderStatusInput,
} = require("./dist/validation.js");

describe("product filter validation", () => {
    it("accepts and normalizes supported filters", () => {
        assert.deepEqual(
            parseProductFilters({
                q: "  mouse ",
                categoria: " Accesorios ",
                precioMin: "10.50",
                precioMax: "50",
                conStock: "true",
                orden: "precio-desc",
            }),
            {
                q: "mouse",
                categoria: "Accesorios",
                precioMin: 10.5,
                precioMax: 50,
                conStock: true,
                orden: "precio-desc",
            },
        );
    });

    it("rejects invalid values, ranges, duplicate values, and unknown filters", () => {
        assert.equal(parseProductFilters({ precioMin: "20", precioMax: "10" }), null);
        assert.equal(parseProductFilters({ precioMin: "-1" }), null);
        assert.equal(parseProductFilters({ conStock: "yes" }), null);
        assert.equal(parseProductFilters({ orden: "precio;drop" }), null);
        assert.equal(parseProductFilters({ q: ["mouse", "laptop"] }), null);
        assert.equal(parseProductFilters({ unknown: "value" }), null);
    });

    it("accepts positive integer IDs and rejects invalid IDs", () => {
        assert.equal(parseProductId("25"), 25);
        assert.equal(parseProductId("0"), null);
        assert.equal(parseProductId("1.5"), null);
        assert.equal(parseProductId("2147483648"), null);
    });
});

describe("product input validation", () => {
    it("trims and accepts a valid product", () => {
        assert.deepEqual(
            parseProductInput({ nombre: "  Headphones ", precio: 19.99, stock: 0 }),
            { nombre: "Headphones", precio: 19.99, stock: 0 },
        );
    });

    it("rejects missing names, non-positive prices, and non-integer stock", () => {
        assert.equal(parseProductInput({ nombre: " ", precio: 10, stock: 1 }), null);
        assert.equal(parseProductInput({ nombre: "Cable", precio: 0, stock: 1 }), null);
        assert.equal(parseProductInput({ nombre: "Cable", precio: 0.001, stock: 1 }), null);
        assert.equal(parseProductInput({ nombre: "Cable", precio: 10, stock: 1.5 }), null);
        assert.equal(parseProductInput({ nombre: "Cable", precio: 10, stock: 2147483648 }), null);
    });
});

describe("admin product input validation", () => {
    it("accepts and normalizes all editable product fields", () => {
        assert.deepEqual(
            parseAdminProductInput({
                nombre: "  Headphones ",
                precio: 19.99,
                stock: 0,
                categoria: " Audio ",
                descripcion: "  Noise cancelling headphones. ",
                imagen_url: " https://images.example.com/headphones.png ",
            }),
            {
                nombre: "Headphones",
                precio: 19.99,
                stock: 0,
                categoria: "Audio",
                descripcion: "Noise cancelling headphones.",
                imagen_url: "https://images.example.com/headphones.png",
            },
        );
        assert.equal(
            parseAdminProductInput({
                nombre: "Cable",
                precio: 5,
                stock: 2,
                categoria: "Accesorios",
                descripcion: "",
                imagen_url: "/images/cable.png",
            })?.imagen_url,
            "/images/cable.png",
        );
    });

    it("rejects missing or invalid product metadata", () => {
        const validProduct = {
            nombre: "Cable",
            precio: 5,
            stock: 2,
            categoria: "Accesorios",
            descripcion: "Cable USB",
            imagen_url: "",
        };
        assert.equal(parseAdminProductInput({ ...validProduct, categoria: " " }), null);
        assert.equal(parseAdminProductInput({ ...validProduct, categoria: "a".repeat(81) }), null);
        assert.equal(parseAdminProductInput({ ...validProduct, descripcion: 42 }), null);
        assert.equal(parseAdminProductInput({ ...validProduct, descripcion: "a".repeat(10_001) }), null);
        assert.equal(parseAdminProductInput({ ...validProduct, imagen_url: "javascript:alert(1)" }), null);
        assert.equal(
            parseAdminProductInput({ ...validProduct, imagen_url: "https://user:pass@example.com/image.png" }),
            null,
        );
    });
});

describe("admin order status validation", () => {
    it("accepts the four supported states and rejects other input", () => {
        for (const estado of ["confirmado", "enviado", "entregado", "cancelado"]) {
            assert.equal(parseOrderStatusInput({ estado }), estado);
        }
        assert.equal(parseOrderStatusInput({ estado: "pendiente" }), null);
        assert.equal(parseOrderStatusInput({ estado: " confirmado " }), null);
        assert.equal(parseOrderStatusInput({}), null);
        assert.equal(parseOrderStatusInput("enviado"), null);
    });
});

describe("order input validation", () => {
    it("validates and merges repeated products in a multi-product order", () => {
        assert.deepEqual(
            parseMultiOrderInput({
                email: " buyer@example.com ",
                items: [
                    { productId: 8, quantity: 2 },
                    { productId: 3, quantity: 1 },
                    { productId: 8, quantity: 4 },
                ],
            }),
            {
                email: "buyer@example.com",
                items: [
                    { productId: 3, quantity: 1 },
                    { productId: 8, quantity: 6 },
                ],
            },
        );
    });

    it("rejects empty or invalid multi-product order items and quantity overflow", () => {
        assert.equal(parseMultiOrderInput({ email: "buyer@example.com", items: [] }), null);
        assert.equal(
            parseMultiOrderInput({ email: "buyer@example.com", items: [{ productId: 1, quantity: 0 }] }),
            null,
        );
        assert.equal(
            parseMultiOrderInput({
                email: "buyer@example.com",
                items: [
                    { productId: 1, quantity: 2_147_483_647 },
                    { productId: 1, quantity: 1 },
                ],
            }),
            null,
        );
    });

    it("trims and accepts a valid order", () => {
        assert.deepEqual(
            parseOrderInput({ email: " buyer@example.com ", productId: 2, quantity: 3 }),
            { email: "buyer@example.com", productId: 2, quantity: 3 },
        );
    });

    it("rejects malformed email, product identifiers, and quantities", () => {
        assert.equal(parseOrderInput({ email: "invalid", productId: 1, quantity: 1 }), null);
        assert.equal(parseOrderInput({ email: "buyer@example.com", productId: 0, quantity: 1 }), null);
        assert.equal(parseOrderInput({ email: "buyer@example.com", productId: 1, quantity: 1.5 }), null);
        assert.equal(parseOrderInput({ email: "buyer@example.com", productId: 1, quantity: 2147483648 }), null);
    });
});

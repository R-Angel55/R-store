const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { parseOrderInput, parseProductInput } = require("./dist/validation.js");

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

describe("order input validation", () => {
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

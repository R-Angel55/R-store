const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { hashPassword, verifyPassword } = require("./dist/auth.js");
const { parseLoginInput, parseRegisterInput } = require("./dist/validation.js");

describe("authentication input validation", () => {
    it("normalizes the email and accepts a valid registration without assigning a role", () => {
        assert.deepEqual(
            parseRegisterInput({
                nombre: "  Ana Pérez ",
                email: " ANA@example.com ",
                password: "A strong password",
                rol: "admin",
            }),
            {
                nombre: "Ana Pérez",
                email: "ana@example.com",
                password: "A strong password",
            },
        );
    });

    it("rejects malformed registration fields and passwords shorter than eight characters", () => {
        assert.equal(
            parseRegisterInput({ nombre: "Ana", email: "not-an-email", password: "password1" }),
            null,
        );
        assert.equal(
            parseRegisterInput({ nombre: "Ana", email: "ana@example.com", password: "short" }),
            null,
        );
        assert.equal(
            parseRegisterInput({ nombre: " ", email: "ana@example.com", password: "password1" }),
            null,
        );
    });

    it("normalizes login email and rejects an invalid email or short password", () => {
        assert.deepEqual(
            parseLoginInput({ email: " USER@example.com ", password: "password1" }),
            { email: "user@example.com", password: "password1" },
        );
        assert.equal(parseLoginInput({ email: "user", password: "password1" }), null);
        assert.equal(parseLoginInput({ email: "user@example.com", password: "short" }), null);
    });
});

describe("scrypt password hashing", () => {
    it("uses a unique salt and verifies only the matching password", async () => {
        const password = "correct horse battery staple";
        const [firstHash, secondHash] = await Promise.all([
            hashPassword(password),
            hashPassword(password),
        ]);

        assert.notEqual(firstHash, secondHash);
        assert.equal(firstHash.includes(password), false);
        assert.equal(await verifyPassword(password, firstHash), true);
        assert.equal(await verifyPassword("incorrect password", firstHash), false);
        assert.equal(await verifyPassword(password, "not-a-scrypt-hash"), false);
    });
});

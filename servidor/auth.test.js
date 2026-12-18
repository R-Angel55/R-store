const assert = require("node:assert/strict");
const express = require("express");
const { describe, it } = require("node:test");
const { createAuthRouter, hashPassword, verifyPassword } = require("./dist/auth.js");
const { parseLoginInput, parseRegisterInput } = require("./dist/validation.js");

async function withAuthServer(pool, run) {
    const app = express();
    app.use(express.json());
    app.use("/auth", createAuthRouter(pool));
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    try {
        await run(`http://127.0.0.1:${address.port}`);
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
}

async function postLogin(baseUrl, email, password) {
    return fetch(`${baseUrl}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
}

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

describe("login rate limiting", () => {
    it("blocks the fifth failed login for the same email and IP with a generic message", async () => {
        const pool = {
            query: async () => ({ rows: [] }),
        };

        await withAuthServer(pool, async (baseUrl) => {
            const statuses = [];
            for (let attempt = 0; attempt < 5; attempt += 1) {
                const response = await postLogin(baseUrl, "unknown@example.com", "wrong-pass");
                statuses.push(response.status);
                if (attempt === 4) {
                    assert.deepEqual(await response.json(), {
                        error: "Demasiados intentos de inicio de sesión. Inténtalo más tarde.",
                    });
                }
            }
            assert.deepEqual(statuses, [401, 401, 401, 401, 429]);

            const blockedResponse = await postLogin(
                baseUrl,
                "unknown@example.com",
                "wrong-pass",
            );
            assert.equal(blockedResponse.status, 429);
        });
    });

    it("allows normal login and clears prior failures after success", async () => {
        const password = "correct-password";
        const user = {
            id: 1,
            nombre: "Ana Pérez",
            email: "known@example.com",
            password_hash: await hashPassword(password),
            rol: "cliente",
            created_at: new Date("2026-01-01T00:00:00Z"),
        };
        const pool = {
            query: async (query) => query.startsWith("SELECT")
                ? { rows: [user] }
                : { rows: [] },
        };

        await withAuthServer(pool, async (baseUrl) => {
            for (let attempt = 0; attempt < 4; attempt += 1) {
                const response = await postLogin(baseUrl, user.email, "incorrect-password");
                assert.equal(response.status, 401);
            }

            const successfulLogin = await postLogin(baseUrl, user.email, password);
            assert.equal(successfulLogin.status, 200);
            assert.deepEqual((await successfulLogin.json()).user, {
                id: user.id,
                nombre: user.nombre,
                email: user.email,
                rol: user.rol,
                created_at: user.created_at.toISOString(),
            });

            for (let attempt = 0; attempt < 4; attempt += 1) {
                const response = await postLogin(baseUrl, user.email, "incorrect-password");
                assert.equal(response.status, 401);
            }
            const fifthFailure = await postLogin(baseUrl, user.email, "incorrect-password");
            assert.equal(fifthFailure.status, 429);
        });
    });
});

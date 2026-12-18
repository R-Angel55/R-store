import {
    createHash,
    randomBytes,
    scrypt as scryptCallback,
    timingSafeEqual,
} from "crypto";
import express, { RequestHandler, Router } from "express";
import { Pool } from "pg";
import { parseLoginInput, parseRegisterInput } from "./validation";

const PASSWORD_KEY_LENGTH = 64;
const PASSWORD_SALT_LENGTH = 16;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_FAILURE_LIMIT = 5;
const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;
export const SESSION_COOKIE_NAME = "rstore_session";
const dummyPasswordHash = hashPassword(randomBytes(32).toString("hex"));

interface LoginFailureWindow {
    attempts: number;
    expiresAt: number;
}

// For multi-instance deployments, replace this process-local map with a shared store.
const loginFailures = new Map<string, LoginFailureWindow>();

export type UserRole = "cliente" | "admin";

export interface AuthenticatedUser {
    id: number;
    nombre: string;
    email: string;
    rol: UserRole;
    created_at: Date;
}

interface StoredUser extends AuthenticatedUser {
    password_hash: string;
}

declare global {
    namespace Express {
        interface Request {
            authenticatedUser?: AuthenticatedUser;
        }
    }
}

function derivePasswordKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scryptCallback(password, salt, PASSWORD_KEY_LENGTH, (error, key) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(key);
        });
    });
}

export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(PASSWORD_SALT_LENGTH);
    const key = await derivePasswordKey(password, salt);
    return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
    const [algorithm, saltHex, keyHex, ...extra] = passwordHash.split("$");
    if (
        algorithm !== "scrypt" ||
        !saltHex ||
        !keyHex ||
        extra.length > 0 ||
        !/^[a-f\d]+$/i.test(saltHex) ||
        !/^[a-f\d]+$/i.test(keyHex)
    ) {
        return false;
    }

    const salt = Buffer.from(saltHex, "hex");
    const expectedKey = Buffer.from(keyHex, "hex");
    if (salt.length !== PASSWORD_SALT_LENGTH || expectedKey.length !== PASSWORD_KEY_LENGTH) {
        return false;
    }

    const actualKey = await derivePasswordKey(password, salt);
    return timingSafeEqual(actualKey, expectedKey);
}

export function hashSessionToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

function readSessionToken(cookieHeader: string | undefined): string | null {
    if (!cookieHeader) {
        return null;
    }

    const prefix = `${SESSION_COOKIE_NAME}=`;
    const cookie = cookieHeader.split(";").map((part) => part.trim())
        .find((part) => part.startsWith(prefix));
    const token = cookie?.slice(prefix.length);
    return token || null;
}

function sessionCookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
    };
}

function publicUser(user: AuthenticatedUser): AuthenticatedUser {
    return {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        created_at: user.created_at,
    };
}

function isDuplicateEmailError(error: unknown): boolean {
    return typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23505" &&
        "constraint" in error &&
        error.constraint === "usuarios_email_unique";
}

function getLoginFailureKey(email: string, ip: string): string {
    return JSON.stringify([email, ip]);
}

function isLoginRateLimited(key: string): boolean {
    const failureWindow = loginFailures.get(key);
    if (!failureWindow) {
        return false;
    }
    if (failureWindow.expiresAt <= Date.now()) {
        loginFailures.delete(key);
        return false;
    }
    return failureWindow.attempts >= LOGIN_FAILURE_LIMIT;
}

function recordLoginFailure(key: string): boolean {
    const now = Date.now();
    const failureWindow = loginFailures.get(key);
    const activeWindow = failureWindow && failureWindow.expiresAt > now
        ? failureWindow
        : { attempts: 0, expiresAt: now + LOGIN_FAILURE_WINDOW_MS };
    activeWindow.attempts += 1;
    loginFailures.set(key, activeWindow);
    return activeWindow.attempts >= LOGIN_FAILURE_LIMIT;
}

function createSessionMiddleware(pool: Pool, optional: boolean): RequestHandler {
    return async (req, res, next): Promise<void> => {
        const token = readSessionToken(req.headers.cookie);
        if (!token) {
            if (optional) {
                next();
                return;
            }
            res.status(401).json({ error: "Autenticación requerida." });
            return;
        }

        try {
            const result = await pool.query<AuthenticatedUser>(
                `SELECT usuario.id, usuario.nombre, usuario.email, usuario.rol, usuario.created_at
                 FROM sesiones AS session
                 JOIN usuarios AS usuario ON usuario.id = session.usuario_id
                 WHERE session.token_hash = $1
                   AND session.expira_en > CURRENT_TIMESTAMP`,
                [hashSessionToken(token)]
            );
            const user = result.rows[0];
            if (!user) {
                if (optional) {
                    next();
                    return;
                }
                res.status(401).json({ error: "Autenticación requerida." });
                return;
            }

            req.authenticatedUser = user;
            next();
        } catch (error) {
            console.error("Error al validar la sesión:", error);
            next(error);
        }
    };
}

export function createAuthenticationMiddleware(pool: Pool): RequestHandler {
    return createSessionMiddleware(pool, false);
}

export function createOptionalAuthenticationMiddleware(pool: Pool): RequestHandler {
    return createSessionMiddleware(pool, true);
}

export const requireAdminRole: RequestHandler = (req, res, next): void => {
    if (!req.authenticatedUser) {
        res.status(401).json({ error: "Autenticación requerida." });
        return;
    }
    if (req.authenticatedUser.rol !== "admin") {
        res.status(403).json({ error: "Permisos insuficientes." });
        return;
    }
    next();
};

export function createAuthRouter(pool: Pool): Router {
    const router = express.Router();
    const authenticate = createAuthenticationMiddleware(pool);

    router.post("/registro", async (req, res): Promise<void> => {
        const input = parseRegisterInput(req.body);
        if (!input) {
            res.status(400).json({ error: "Nombre, correo o contraseña no válidos." });
            return;
        }

        try {
            const passwordHash = await hashPassword(input.password);
            const result = await pool.query<AuthenticatedUser>(
                `INSERT INTO usuarios (nombre, email, password_hash, rol)
                 VALUES ($1, $2, $3, 'cliente')
                 RETURNING id, nombre, email, rol, created_at`,
                [input.nombre, input.email, passwordHash]
            );
            const user = result.rows[0];
            if (!user) {
                throw new Error("No se recibió el usuario registrado.");
            }
            res.status(201).json({ user: publicUser(user) });
        } catch (error) {
            if (isDuplicateEmailError(error)) {
                res.status(409).json({ error: "El correo ya está registrado." });
                return;
            }
            console.error("Error en POST /auth/registro:", error);
            res.status(500).json({ error: "No fue posible registrar el usuario." });
        }
    });

    router.post("/login", async (req, res): Promise<void> => {
        const input = parseLoginInput(req.body);
        if (!input) {
            res.status(400).json({ error: "Correo o contraseña no válidos." });
            return;
        }

        const loginFailureKey = getLoginFailureKey(
            input.email,
            req.ip ?? req.socket.remoteAddress ?? "unknown",
        );
        if (isLoginRateLimited(loginFailureKey)) {
            res.status(429).json({ error: "Demasiados intentos de inicio de sesión. Inténtalo más tarde." });
            return;
        }

        try {
            const result = await pool.query<StoredUser>(
                `SELECT id, nombre, email, password_hash, rol, created_at
                 FROM usuarios
                 WHERE email = $1`,
                [input.email]
            );
            const user = result.rows[0];
            const passwordHash = user?.password_hash ?? await dummyPasswordHash;
            const passwordMatches = await verifyPassword(input.password, passwordHash);
            if (!user || !passwordMatches) {
                if (recordLoginFailure(loginFailureKey)) {
                    res.status(429).json({
                        error: "Demasiados intentos de inicio de sesión. Inténtalo más tarde.",
                    });
                    return;
                }
                res.status(401).json({ error: "Credenciales inválidas." });
                return;
            }

            const token = randomBytes(32).toString("base64url");
            const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
            await pool.query(
                `INSERT INTO sesiones (usuario_id, token_hash, expira_en)
                 VALUES ($1, $2, $3)`,
                [user.id, hashSessionToken(token), expiresAt]
            );
            loginFailures.delete(loginFailureKey);
            res.cookie(SESSION_COOKIE_NAME, token, {
                ...sessionCookieOptions(),
                expires: expiresAt,
            });
            res.json({ user: publicUser(user) });
        } catch (error) {
            console.error("Error en POST /auth/login:", error);
            res.status(500).json({ error: "No fue posible iniciar sesión." });
        }
    });

    router.post("/logout", async (req, res): Promise<void> => {
        const token = readSessionToken(req.headers.cookie);
        try {
            if (token) {
                await pool.query(
                    "DELETE FROM sesiones WHERE token_hash = $1",
                    [hashSessionToken(token)]
                );
            }
            res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
            res.status(204).end();
        } catch (error) {
            console.error("Error en POST /auth/logout:", error);
            res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
            res.status(500).json({ error: "No fue posible cerrar sesión." });
        }
    });

    router.get("/me", authenticate, (req, res): void => {
        const user = req.authenticatedUser;
        if (!user) {
            res.status(401).json({ error: "Autenticación requerida." });
            return;
        }
        res.json({ user: publicUser(user) });
    });

    return router;
}

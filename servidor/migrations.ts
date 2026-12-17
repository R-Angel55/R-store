import { readdir, readFile } from "fs/promises";
import path from "path";
import { Pool } from "pg";

const migrationDirectory = path.resolve(__dirname, "../../db/migrations");
const seedFilePath = path.resolve(__dirname, "../../db/seed.sql");
const migrationLockId = 731004201;

interface Migration {
    version: string;
    filePath: string;
}

async function getMigrations(): Promise<Migration[]> {
    const files = await readdir(migrationDirectory);
    const migrations = files
        .filter((file) => /^\d+_[a-z0-9_-]+\.sql$/i.test(file))
        .map((file) => ({
            version: file.slice(0, file.indexOf("_")),
            filePath: path.join(migrationDirectory, file),
        }))
        .sort((left, right) => Number(left.version) - Number(right.version));

    for (let index = 1; index < migrations.length; index += 1) {
        if (migrations[index - 1]?.version === migrations[index]?.version) {
            throw new Error(`Hay más de una migración para la versión ${migrations[index]?.version}.`);
        }
    }

    if (migrations.length === 0) {
        throw new Error(`No se encontraron migraciones en ${migrationDirectory}.`);
    }

    return migrations;
}

export async function runMigrations(pool: Pool): Promise<void> {
    const migrations = await getMigrations();
    const client = await pool.connect();

    try {
        const freshDatabaseResult = await client.query<{ is_fresh: boolean }>(
            `SELECT to_regclass('productos') IS NULL
                    AND to_regclass('pedidos') IS NULL
                    AND to_regclass('pedido_detalle') IS NULL AS is_fresh`
        );
        const isFreshDatabase = freshDatabaseResult.rows[0]?.is_fresh === true;

        for (const [index, migration] of migrations.entries()) {
            await client.query("BEGIN");
            try {
                await client.query("SELECT pg_advisory_xact_lock($1)", [migrationLockId]);
                await client.query(
                    `CREATE TABLE IF NOT EXISTS schema_migrations (
                        version TEXT PRIMARY KEY,
                        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )`
                );

                const applied = await client.query(
                    "SELECT 1 FROM schema_migrations WHERE version = $1",
                    [migration.version]
                );
                if (applied.rowCount === 0) {
                    const sql = await readFile(migration.filePath, "utf8");
                    await client.query(sql);
                    if (index === 0 && isFreshDatabase) {
                        const seedSql = await readFile(seedFilePath, "utf8");
                        await client.query(seedSql);
                    }
                    await client.query(
                        "INSERT INTO schema_migrations (version) VALUES ($1)",
                        [migration.version]
                    );
                    console.log(`Migración aplicada: ${migration.version}`);
                }

                await client.query("COMMIT");
            } catch (error) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error("Error al revertir la migración:", rollbackError);
                }
                throw error;
            }
        }
    } finally {
        client.release();
    }
}

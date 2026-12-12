import { neon } from "@neondatabase/serverless";
import "dotenv/config";

export const sql = neon(process.env.DATABASE_URL ?? "postgresql://unset@localhost/unset");

/** Checks the connection and creates the table on a fresh database (no-op otherwise). */
export async function initDB() {
    try {
        await sql`
            CREATE TABLE IF NOT EXISTS transactions (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                amount DECIMAL(12, 2) NOT NULL,
                type VARCHAR(16) NOT NULL,
                category VARCHAR(64) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `;
        await sql`CREATE INDEX IF NOT EXISTS transactions_user_id_idx ON transactions (user_id)`;
        console.log("Database connected");
    } catch (err) {
        console.error("Database connection failed", err);
        throw err;
    }
}

import { sql } from "../config/db.js";
import { parseId, validateNewTransaction } from "../lib/validation.js";

// Every query is scoped to req.userId, the id from the verified Clerk token.

export async function getTransactions(req, res, next) {
    try {
        const transactions = await sql`
            SELECT * FROM transactions WHERE user_id = ${req.userId} ORDER BY id DESC
        `;
        res.json(transactions);
    } catch (err) {
        next(err);
    }
}

export async function getSummary(req, res, next) {
    try {
        const [row] = await sql`
            SELECT
                COALESCE(SUM(amount), 0) AS balance,
                COALESCE(SUM(amount) FILTER (WHERE amount > 0), 0) AS income,
                COALESCE(SUM(amount) FILTER (WHERE amount < 0), 0) AS expenses
            FROM transactions
            WHERE user_id = ${req.userId}
        `;
        const expenses = Math.abs(Number(row.expenses));
        res.json({
            balance: Number(row.balance),
            income: Number(row.income),
            expenses,
            // Older app builds read `expense` as a negative number.
            expense: -expenses,
        });
    } catch (err) {
        next(err);
    }
}

export async function searchTransactions(req, res, next) {
    try {
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        if (!search) {
            return res.status(400).json({ error: "Please provide a search term, e.g. ?search=rent" });
        }
        const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;

        const transactions = await sql`
            SELECT * FROM transactions
            WHERE user_id = ${req.userId}
              AND (title ILIKE ${pattern} OR category ILIKE ${pattern} OR type ILIKE ${pattern})
            ORDER BY id DESC
        `;
        res.json(transactions);
    } catch (err) {
        next(err);
    }
}

export async function createTransaction(req, res, next) {
    try {
        const { value, errors } = validateNewTransaction(req.body);
        if (errors) return res.status(400).json({ error: "Invalid transaction", fields: errors });

        const [transaction] = await sql`
            INSERT INTO transactions (user_id, title, amount, type, category)
            VALUES (${req.userId}, ${value.title}, ${value.amount}, ${value.type}, ${value.category})
            RETURNING *
        `;
        res.status(201).json(transaction);
    } catch (err) {
        next(err);
    }
}

export async function deleteTransaction(req, res, next) {
    try {
        const id = parseId(req.params.id);
        if (id === null) return res.status(400).json({ error: "Invalid transaction id" });

        const result = await sql`
            DELETE FROM transactions WHERE id = ${id} AND user_id = ${req.userId} RETURNING id
        `;
        if (result.length === 0) return res.status(404).json({ error: "Transaction not found" });

        res.json({ message: "Transaction deleted", id });
    } catch (err) {
        next(err);
    }
}

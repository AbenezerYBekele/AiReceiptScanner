import { CATEGORY_IDS, TRANSACTION_TYPES } from "./categories.js";

export const MAX_TITLE_LENGTH = 100;
export const MAX_AMOUNT = 1_000_000_000;

/**
 * Validates a new transaction from the request body.
 * Returns { value } with the cleaned transaction, or { errors } keyed by field.
 * The amount's sign always follows `type`: expenses are stored negative.
 */
export function validateNewTransaction(body) {
    const errors = {};
    const input = body && typeof body === "object" ? body : {};

    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (!title) errors.title = "title is required";
    else if (title.length > MAX_TITLE_LENGTH) errors.title = `title must be at most ${MAX_TITLE_LENGTH} characters`;

    const amount = typeof input.amount === "string" ? Number(input.amount) : input.amount;
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount === 0) {
        errors.amount = "amount must be a non-zero number";
    } else if (Math.abs(amount) > MAX_AMOUNT) {
        errors.amount = "amount is too large";
    }

    if (!TRANSACTION_TYPES.includes(input.type)) errors.type = `type must be one of: ${TRANSACTION_TYPES.join(", ")}`;
    if (!CATEGORY_IDS.includes(input.category)) {
        errors.category = `category must be one of: ${CATEGORY_IDS.join(", ")}`;
    }

    if (Object.keys(errors).length > 0) return { errors };

    const magnitude = Math.round(Math.abs(amount) * 100) / 100;
    return {
        value: {
            title,
            amount: input.type === "expense" ? -magnitude : magnitude,
            type: input.type,
            category: input.category,
        },
    };
}

export function parseId(raw) {
    return /^\d+$/.test(String(raw)) ? Number(raw) : null;
}

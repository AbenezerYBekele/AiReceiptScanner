import { CATEGORY_IDS } from "./categories.js";

/**
 * Normalises Gemini's JSON output into { title, amount, type, category }.
 * Never throws: unreadable values come back empty for the user to fill in.
 */
export function parseReceiptResponse(text) {
    let raw = {};
    if (typeof text === "string" && text.trim()) {
        try {
            const parsed = JSON.parse(text.replace(/```(?:json)?/gi, "").trim());
            if (parsed && typeof parsed === "object") raw = parsed;
        } catch {
            // Leave raw empty.
        }
    }

    const amount = Number(String(raw.amount ?? "").replace(/[^0-9.-]/g, ""));
    const type = String(raw.type ?? "").toLowerCase().trim();
    const category = String(raw.category ?? "").toLowerCase().trim();

    return {
        title: String(raw.title ?? "").trim().slice(0, 100),
        amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : null,
        type: type === "income" ? "income" : "expense",
        category: CATEGORY_IDS.includes(category) ? category : "other",
    };
}

import { CATEGORY_IDS } from "../lib/categories.js";
import { parseReceiptResponse } from "../lib/receiptParser.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const PROMPT = `You are reading a photo of a receipt or payslip.
Return JSON with:
- title: the merchant or payer name, short
- amount: the final total as a number, without currency symbols
- type: "expense" for purchases and bills, "income" for pay, refunds or deposits
- category: one of ${CATEGORY_IDS.join(", ")}
If a value cannot be read, use an empty string (or 0 for amount).`;

const RESPONSE_SCHEMA = {
    type: "OBJECT",
    properties: {
        title: { type: "STRING" },
        amount: { type: "NUMBER" },
        type: { type: "STRING", enum: ["income", "expense"] },
        category: { type: "STRING", enum: CATEGORY_IDS },
    },
    required: ["title", "amount", "type", "category"],
};

export class UpstreamError extends Error {}

/** Sends a receipt image to Gemini and returns the extracted fields. */
export async function extractReceipt({ image, mimeType }, apiKey = process.env.GEMINI_API_KEY) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
            contents: [{ parts: [{ text: PROMPT }, { inlineData: { mimeType, data: image } }] }],
            generationConfig: { responseMimeType: "application/json", responseSchema: RESPONSE_SCHEMA, temperature: 0 },
        }),
        signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
        throw new UpstreamError(`Gemini request failed with status ${response.status}`);
    }

    const data = await response.json();
    return parseReceiptResponse(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "");
}

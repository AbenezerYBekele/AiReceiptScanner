import { describe, expect, it } from "vitest";
import { parseReceiptResponse } from "../lib/receiptParser.js";
import { parseId, validateNewTransaction } from "../lib/validation.js";

describe("validateNewTransaction", () => {
    it("cleans a valid expense", () => {
        expect(validateNewTransaction({ title: " Tea ", amount: "3.333", type: "expense", category: "food" })).toEqual({
            value: { title: "Tea", amount: -3.33, type: "expense", category: "food" },
        });
    });

    it("rejects zero, huge and non-numeric amounts", () => {
        for (const amount of [0, 2e9, "x", null]) {
            expect(validateNewTransaction({ title: "A", amount, type: "income", category: "income" }).errors).toHaveProperty(
                "amount"
            );
        }
    });

    it("handles a missing body", () => {
        expect(validateNewTransaction(undefined).errors).toBeDefined();
    });
});

describe("parseId", () => {
    it("accepts only positive integers", () => {
        expect(parseId("12")).toBe(12);
        expect(parseId("1.5")).toBeNull();
        expect(parseId("-1")).toBeNull();
        expect(parseId("1 OR 1=1")).toBeNull();
    });
});

describe("parseReceiptResponse", () => {
    it("handles fenced JSON and normalises values", () => {
        expect(parseReceiptResponse('```json\n{"title":"Pay","amount":"$1,200","type":"INCOME","category":"Income"}\n```')).toEqual({
            title: "Pay",
            amount: 1200,
            type: "income",
            category: "income",
        });
    });
});

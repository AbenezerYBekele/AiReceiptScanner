import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { sql } from "../config/db.js";
import { sqlCall } from "./helpers.js";

const app = createApp();
const asUser = (req, userId = "user_a") => req.set("x-test-user-id", userId);

beforeEach(() => {
    sql.mockResolvedValue([]);
});

describe("authentication", () => {
    it.each([
        ["get", "/transactions/user_a"],
        ["get", "/transactions/summary/user_a"],
        ["get", "/transactions?search=rent"],
        ["post", "/transactions"],
        ["delete", "/transactions/1"],
        ["post", "/receipts/scan"],
    ])("rejects %s %s without a session", async (method, path) => {
        const res = await request(app)[method](path);
        expect(res.status).toBe(401);
        expect(sql).not.toHaveBeenCalled();
    });

    it("forbids reading another user's transactions", async () => {
        const res = await asUser(request(app).get("/transactions/user_b"));
        expect(res.status).toBe(403);
        expect(sql).not.toHaveBeenCalled();
    });

    it("forbids reading another user's summary", async () => {
        const res = await asUser(request(app).get("/transactions/summary/user_b"));
        expect(res.status).toBe(403);
    });
});

describe("GET /transactions/:userId", () => {
    it("returns the caller's transactions", async () => {
        sql.mockResolvedValue([{ id: 1, title: "Rent" }]);
        const res = await asUser(request(app).get("/transactions/user_a"));

        expect(res.status).toBe(200);
        expect(res.body).toEqual([{ id: 1, title: "Rent" }]);
        expect(sqlCall(sql).values).toEqual(["user_a"]);
    });

    it("returns an empty list (not 404) for a new user", async () => {
        const res = await asUser(request(app).get("/transactions/user_a"));
        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });
});

describe("GET /transactions/summary/:userId", () => {
    it("returns numeric totals with expenses as a positive number", async () => {
        sql.mockResolvedValue([{ balance: "150.00", income: "1000.00", expenses: "-850.00" }]);
        const res = await asUser(request(app).get("/transactions/summary/user_a"));

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ balance: 150, income: 1000, expenses: 850, expense: -850 });
        expect(sqlCall(sql).values).toEqual(["user_a"]);
    });
});

describe("GET /transactions?search=", () => {
    it("only searches the caller's transactions", async () => {
        await asUser(request(app).get("/transactions?search=rent"));

        const { text, values } = sqlCall(sql);
        expect(text).toContain("WHERE user_id = ?");
        expect(values[0]).toBe("user_a");
        expect(values[1]).toBe("%rent%");
    });

    it("escapes LIKE wildcards in the search term", async () => {
        await asUser(request(app).get("/transactions?search=50%25_off"));
        expect(sqlCall(sql).values[1]).toBe("%50\\%\\_off%");
    });

    it("requires a search term", async () => {
        const res = await asUser(request(app).get("/transactions"));
        expect(res.status).toBe(400);
    });
});

describe("POST /transactions", () => {
    const body = { title: " Groceries ", amount: 42.5, type: "expense", category: "food" };

    it("stores the transaction for the token's user, ignoring user_id in the body", async () => {
        sql.mockResolvedValue([{ id: 9 }]);
        const res = await asUser(request(app).post("/transactions").send({ ...body, user_id: "user_b" }));

        expect(res.status).toBe(201);
        expect(sqlCall(sql).values).toEqual(["user_a", "Groceries", -42.5, "expense", "food"]);
    });

    it("makes income positive even if a negative amount is sent", async () => {
        sql.mockResolvedValue([{ id: 9 }]);
        await asUser(
            request(app).post("/transactions").send({ ...body, amount: -100, type: "income", category: "income" })
        );
        expect(sqlCall(sql).values[2]).toBe(100);
    });

    it("rejects invalid input with field errors", async () => {
        const res = await asUser(
            request(app).post("/transactions").send({ title: "", amount: "abc", type: "gift", category: "crypto" })
        );

        expect(res.status).toBe(400);
        expect(Object.keys(res.body.fields).sort()).toEqual(["amount", "category", "title", "type"]);
        expect(sql).not.toHaveBeenCalled();
    });

    it("rejects malformed JSON", async () => {
        const res = await asUser(request(app).post("/transactions").set("Content-Type", "application/json").send("{"));
        expect(res.status).toBe(400);
    });
});

describe("DELETE /transactions/:id", () => {
    it("only deletes the caller's own transaction", async () => {
        sql.mockResolvedValue([{ id: 5 }]);
        const res = await asUser(request(app).delete("/transactions/5"));

        expect(res.status).toBe(200);
        const { text, values } = sqlCall(sql);
        expect(text).toContain("WHERE id = ? AND user_id = ?");
        expect(values).toEqual([5, "user_a"]);
    });

    it("returns 404 for someone else's (or a missing) transaction", async () => {
        sql.mockResolvedValue([]);
        const res = await asUser(request(app).delete("/transactions/5"));
        expect(res.status).toBe(404);
    });

    it("rejects non-numeric ids", async () => {
        const res = await asUser(request(app).delete("/transactions/1;DROP"));
        expect(res.status).toBe(400);
        expect(sql).not.toHaveBeenCalled();
    });
});

describe("errors", () => {
    it("hides database errors behind a 500", async () => {
        sql.mockRejectedValue(new Error("connection refused at 10.0.0.1"));
        const res = await asUser(request(app).get("/transactions/user_a"));

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: "Internal Server Error" });
    });

    it("returns JSON 404 for unknown routes", async () => {
        const res = await request(app).get("/nope");
        expect(res.status).toBe(404);
    });
});

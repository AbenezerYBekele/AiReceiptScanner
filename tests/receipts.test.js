import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";

const app = createApp();
const scan = (body) => request(app).post("/receipts/scan").set("x-test-user-id", "user_a").send(body);

function mockGemini(text, { ok = true, status = 200 } = {}) {
    const fetchMock = vi.fn().mockResolvedValue({
        ok,
        status,
        json: () => Promise.resolve({ candidates: [{ content: { parts: [{ text }] } }] }),
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "server-key");
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

describe("POST /receipts/scan", () => {
    it("extracts fields with the server-side key", async () => {
        const fetchMock = mockGemini('{"title":"Shell","amount":40.129,"type":"expense","category":"transportation"}');

        const res = await scan({ image: "data:image/jpeg;base64,QUJD", mimeType: "image/jpeg" });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ title: "Shell", amount: 40.13, type: "expense", category: "transportation" });

        const [url, options] = fetchMock.mock.calls[0];
        expect(url).not.toContain("server-key");
        expect(options.headers["x-goog-api-key"]).toBe("server-key");
        expect(JSON.parse(options.body).contents[0].parts[1].inlineData.data).toBe("QUJD");
    });

    it("falls back to safe defaults when the model output is unusable", async () => {
        mockGemini("sorry, I can't read that");
        const res = await scan({ image: "QUJD" });
        expect(res.body).toEqual({ title: "", amount: null, type: "expense", category: "other" });
    });

    it("validates the image", async () => {
        expect((await scan({})).status).toBe(400);
        expect((await scan({ image: "QUJD", mimeType: "application/pdf" })).status).toBe(400);
    });

    it("accepts phone-sized images above the default JSON limit", async () => {
        mockGemini('{"title":"Big","amount":1,"type":"expense","category":"other"}');
        const res = await scan({ image: "A".repeat(2 * 1024 * 1024) });
        expect(res.status).toBe(200);
    });

    it("returns 502 when Gemini fails", async () => {
        mockGemini("", { ok: false, status: 500 });
        const res = await scan({ image: "QUJD" });
        expect(res.status).toBe(502);
    });

    it("returns 503 when scanning is not configured", async () => {
        vi.stubEnv("GEMINI_API_KEY", "");
        const res = await scan({ image: "QUJD" });
        expect(res.status).toBe(503);
    });
});

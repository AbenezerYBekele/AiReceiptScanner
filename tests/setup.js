import { vi } from "vitest";

// Tests authenticate with an `x-test-user-id` header instead of a real Clerk token.
vi.mock("@clerk/express", () => ({
    clerkMiddleware: () => (_req, _res, next) => next(),
    getAuth: (req) => ({ userId: req.headers["x-test-user-id"] ?? null }),
}));

vi.mock("../config/db.js", () => ({ sql: vi.fn(), initDB: vi.fn() }));

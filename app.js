import cors from "cors";
import express from "express";
import { authenticate } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { createRateLimiter } from "./middleware/rateLimiter.js";
import receiptsRoute from "./routes/receiptsRoute.js";
import transactionsRoute from "./routes/transactionsRoute.js";

const apiLimiter = createRateLimiter({ prefix: "api", requests: 60, window: "60 s" });
const scanLimiter = createRateLimiter({ prefix: "scan", requests: 10, window: "60 s" });

export function createApp() {
    const app = express();
    app.disable("x-powered-by");
    app.use(cors());

    app.get("/", (_req, res) => {
        res.json({ status: "ok" });
    });

    // Receipt images are sent as base64, so this route gets a larger body limit.
    // It is mounted before the global JSON parser, which keeps the default 100 kB cap.
    app.use("/receipts", express.json({ limit: "10mb" }), authenticate, scanLimiter, receiptsRoute);

    app.use(express.json());
    app.use("/transactions", authenticate, apiLimiter, transactionsRoute);

    app.use(notFound);
    app.use(errorHandler);
    return app;
}

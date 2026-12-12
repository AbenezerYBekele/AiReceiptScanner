import "dotenv/config";
import { createApp } from "./app.js";
import { initDB } from "./config/db.js";

const REQUIRED_ENV = ["DATABASE_URL", "CLERK_SECRET_KEY", "CLERK_PUBLISHABLE_KEY"];
const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}. See .env.example.`);
    process.exit(1);
}
if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is not set: POST /receipts/scan will return 503.");
}

const PORT = process.env.PORT || 5001;
const app = createApp();
let server;

initDB()
    .then(() => {
        server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch(() => process.exit(1));

function shutdown() {
    if (!server) process.exit(0);
    server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

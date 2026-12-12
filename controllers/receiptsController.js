import { extractReceipt, UpstreamError } from "../services/gemini.js";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const MAX_IMAGE_CHARS = 8 * 1024 * 1024; // base64 length, roughly 6 MB of image

export async function scanReceipt(req, res, next) {
    if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Receipt scanning is not configured on the server" });
    }

    const { image, mimeType = "image/jpeg" } = req.body ?? {};
    if (typeof image !== "string" || image.length === 0) {
        return res.status(400).json({ error: "image (base64) is required" });
    }
    if (image.length > MAX_IMAGE_CHARS) {
        return res.status(413).json({ error: "Image is too large" });
    }
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
        return res.status(400).json({ error: `mimeType must be one of: ${ALLOWED_MIME_TYPES.join(", ")}` });
    }

    try {
        const result = await extractReceipt({ image: image.replace(/^data:[^;]+;base64,/, ""), mimeType });
        res.json(result);
    } catch (err) {
        if (err instanceof UpstreamError || err?.name === "TimeoutError") {
            console.error(err);
            return res.status(502).json({ error: "Could not read the receipt right now. Please try again." });
        }
        next(err);
    }
}

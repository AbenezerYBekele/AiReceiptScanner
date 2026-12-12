export function notFound(_req, res) {
    res.status(404).json({ error: "Not found" });
}

// Express only treats a middleware as an error handler when it takes four arguments.
export function errorHandler(err, _req, res, _next) {
    if (err.type === "entity.too.large") {
        return res.status(413).json({ error: "Request body is too large" });
    }
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Request body must be valid JSON" });
    }
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
}

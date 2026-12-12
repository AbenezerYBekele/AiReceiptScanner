import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const hasUpstash = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

/**
 * Per-user sliding-window rate limit backed by Upstash Redis.
 * Without Upstash credentials (local development, tests) it lets requests through.
 */
export function createRateLimiter({ prefix, requests, window }) {
    if (!hasUpstash) return (_req, _res, next) => next();

    const limiter = new Ratelimit({
        redis: Redis.fromEnv(),
        limiter: Ratelimit.slidingWindow(requests, window),
        prefix: `ratelimit:${prefix}`,
    });

    return async (req, res, next) => {
        try {
            const { success } = await limiter.limit(req.userId ?? req.ip);
            if (!success) {
                return res.status(429).json({ error: "Too many requests. Please try again in a minute." });
            }
        } catch (err) {
            // Fail open: a Redis outage should not take the API down.
            console.error("Rate limiter error", err);
        }
        next();
    };
}

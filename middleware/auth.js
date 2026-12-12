import { clerkMiddleware, getAuth } from "@clerk/express";

/**
 * Rejects requests without a valid Clerk session token and exposes the
 * verified user id as req.userId. Handlers must use req.userId, never a
 * user id sent by the client.
 */
function requireUser(req, res, next) {
    const { userId } = getAuth(req);
    if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
    }
    req.userId = userId;
    next();
}

export const authenticate = [clerkMiddleware(), requireUser];

/** For routes with :userId in the path: callers may only access their own data. */
export function requireSameUser(req, res, next) {
    if (req.params.userId !== req.userId) {
        return res.status(403).json({ error: "You can only access your own transactions" });
    }
    next();
}

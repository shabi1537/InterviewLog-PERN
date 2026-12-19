// Per-process guard for recovery requests. A shared store is needed across replicas.
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

exports.recoveryRateLimit = (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    if (attempts.size >= 10000 && !attempts.has(key)) {
        for (const [address, entry] of attempts) {
            if (entry.until <= now) attempts.delete(address);
        }
        if (attempts.size >= 10000) {
            return res.status(429).json({
                success: false, message: 'Please try again later', errorCode: 'RATE_LIMITED',
            });
        }
    }
    const entry = attempts.get(key);
    const current = !entry || entry.until <= now
        ? { count: 0, until: now + WINDOW_MS } : entry;
    current.count++;
    attempts.set(key, current);
    if (current.count > MAX_ATTEMPTS) {
        res.set('Retry-After', String(Math.ceil((current.until - now) / 1000)));
        return res.status(429).json({
            success: false, message: 'Please try again later', errorCode: 'RATE_LIMITED',
        });
    }
    next();
};

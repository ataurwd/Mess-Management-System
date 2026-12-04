const AUTH_TTL_MS = 60 * 1000;
const RESPONSE_TTL_MS = 30 * 1000;
const MAX_CACHE_ENTRIES = 2000;

const authCache = new Map();
const responseCache = new Map();

function pruneIfNeeded(map) {
    if (map.size < MAX_CACHE_ENTRIES) return;
    const now = Date.now();
    map.forEach((entry, key) => {
        if (entry.expiresAt <= now) {
            map.delete(key);
        }
    });
    if (map.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = map.keys().next().value;
        if (oldestKey !== undefined) {
            map.delete(oldestKey);
        }
    }
}

function getCachedAuthUser(userId, messId) {
    const key = `${userId}:${messId}`;
    const entry = authCache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
        authCache.delete(key);
        return null;
    }
    return entry.value;
}

function setCachedAuthUser(userId, messId, userDoc) {
    pruneIfNeeded(authCache);
    authCache.set(`${userId}:${messId}`, {
        value: userDoc,
        expiresAt: Date.now() + AUTH_TTL_MS,
    });
}

function invalidateAuthUser(userId, messId) {
    if (userId && messId) {
        authCache.delete(`${userId}:${messId}`);
        return;
    }
    const prefix = userId ? `${userId}:` : null;
    const suffix = messId ? `:${messId}` : null;
    authCache.forEach((_, key) => {
        if ((prefix && key.startsWith(prefix)) || (suffix && key.endsWith(suffix))) {
            authCache.delete(key);
        }
    });
}

function invalidateMessCache(messId) {
    if (!messId) return;
    const prefix = `${messId}:`;
    responseCache.forEach((_, key) => {
        if (key.startsWith(prefix)) {
            responseCache.delete(key);
        }
    });
}

function buildCacheKey(req) {
    const messId = String(req.auth.messId);
    if (req.originalUrl.startsWith('/api/v1/user/getProfile')) {
        return `${messId}:u:${req.auth.id}:${req.originalUrl}`;
    }
    return `${messId}:${req.originalUrl}`;
}

function messResponseCache(req, res, next) {
    if (!req.auth || !req.auth.messId) {
        return next();
    }

    const messId = String(req.auth.messId);

    if (req.method !== 'GET') {
        res.on('finish', () => {
            if (res.statusCode < 400) {
                invalidateMessCache(messId);
                if (req.originalUrl.startsWith('/api/v1/user')) {
                    invalidateAuthUser(null, messId);
                }
            }
        });
        return next();
    }

    const key = buildCacheKey(req);
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
        res.setHeader('X-Cache', 'HIT');
        return res.status(cached.status).json(cached.body);
    }
    if (cached) {
        responseCache.delete(key);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300 && body && body.success !== false) {
            pruneIfNeeded(responseCache);
            responseCache.set(key, {
                status: res.statusCode,
                body,
                expiresAt: Date.now() + RESPONSE_TTL_MS,
            });
            if (!res.headersSent) {
                res.setHeader('X-Cache', 'MISS');
            }
        }
        return originalJson(body);
    };

    return next();
}

module.exports = {
    getCachedAuthUser,
    setCachedAuthUser,
    invalidateAuthUser,
    invalidateMessCache,
    messResponseCache,
};

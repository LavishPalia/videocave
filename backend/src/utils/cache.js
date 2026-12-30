import { createClient } from "redis";

let client = null;
let ready = false;

export const isRedisReady = () => Boolean(client && ready);

/**
 * Connects to Redis when REDIS_URL is configured. Fails open so local dev
 * and deployments without Redis keep serving requests normally.
 */
export const connectRedis = async () => {
  const url = process.env.REDIS_URL;
  if (!url) {
    console.log("Redis not configured (REDIS_URL missing) — caching disabled.");
    return null;
  }

  try {
    client = createClient({ url });
    client.on("error", (err) => {
      ready = false;
      console.error("Redis client error:", err?.message || err);
    });
    client.on("ready", () => {
      ready = true;
      console.log("Redis cache connected.");
    });
    await client.connect();
    ready = true;
    return client;
  } catch (err) {
    ready = false;
    client = null;
    console.error(
      "Redis connection failed — continuing without cache:",
      err?.message || err
    );
    return null;
  }
};

/**
 * Express middleware that caches 200 JSON GET responses in Redis.
 * Set `skipAuthenticated: true` for endpoints whose payload includes
 * user-specific flags like `isLiked` or `isSubscribed`.
 */
export const cacheMiddleware = (
  prefix,
  ttlSeconds = 60,
  { skipAuthenticated = false } = {}
) => {
  return async (req, res, next) => {
    if (req.method !== "GET" || !isRedisReady()) {
      return next();
    }
    if (skipAuthenticated && req.user) {
      return next();
    }

    const key = `vc:${prefix}:${req.originalUrl}`;
    try {
      const cached = await client.get(key);
      if (cached) {
        res.set("X-Cache", "HIT");
        return res.status(200).json(JSON.parse(cached));
      }
    } catch (err) {
      console.error("Redis GET error:", err?.message || err);
      return next();
    }

    res.set("X-Cache", "MISS");
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200 && isRedisReady()) {
        client
          .setEx(key, ttlSeconds, JSON.stringify(body))
          .catch((err) =>
            console.error("Redis SETEX error:", err?.message || err)
          );
      }
      return originalJson(body);
    };

    return next();
  };
};

/**
 * Non-blocking SCAN-based cache invalidation for a given key prefix.
 */
export const invalidateCachePrefix = async (prefix) => {
  if (!isRedisReady()) return;

  const pattern = `vc:${prefix}:*`;
  try {
    const keys = [];
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      keys.push(key);
      if (keys.length >= 200) {
        await client.del(keys.splice(0, keys.length));
      }
    }
    if (keys.length > 0) {
      await client.del(keys);
    }
  } catch (err) {
    console.error("Redis invalidation error:", err?.message || err);
  }
};

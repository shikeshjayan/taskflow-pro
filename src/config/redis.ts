import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  lazyConnect: true,
});

let hasLoggedRedisError = false;

redis.on("error", (error: Error) => {
  if (!hasLoggedRedisError) {
    console.warn(`[redis] connection error: ${error.message}`);
    hasLoggedRedisError = true;
  }
});

redis.on("connect", () => {
  hasLoggedRedisError = false;
  console.log("[redis] connected");
});

export const initRedis = async (): Promise<void> => {
  try {
    if (redis.status === "ready" || redis.status === "connecting" || redis.status === "connect") {
      return;
    }
    await redis.connect();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Redis connection error";
    if (!hasLoggedRedisError) {
      console.warn(`[redis] initial connection failed: ${message}`);
      hasLoggedRedisError = true;
    }
  }
};

export const getCache = async <T>(key: string): Promise<T | null> => {
  try {
    const value = await redis.get(key);
    if (!value) {
      return null;
    }
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

export const setCache = async <T>(key: string, value: T, ttlSeconds = 300): Promise<void> => {
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // Graceful fallback when Redis is unavailable.
  }
};

export const deleteCache = async (key: string): Promise<void> => {
  try {
    await redis.del(key);
  } catch {
    // Graceful fallback when Redis is unavailable.
  }
};

export const deleteCacheByPattern = async (pattern: string): Promise<void> => {
  try {
    const stream = redis.scanStream({ match: pattern, count: 100 });
    const keys: string[] = [];

    await new Promise<void>((resolve, reject) => {
      stream.on("data", (batch: string[]) => {
        if (batch.length > 0) {
          keys.push(...batch);
        }
      });
      stream.on("end", () => resolve());
      stream.on("error", (error: Error) => reject(error));
    });

    if (keys.length === 0) {
      return;
    }

    const chunkSize = 100;
    for (let index = 0; index < keys.length; index += chunkSize) {
      const chunk = keys.slice(index, index + chunkSize);
      await redis.del(...chunk);
    }
  } catch {
    // Graceful fallback when Redis is unavailable.
  }
};

export const boardListsCacheKey = (boardId: string): string => `board:${boardId}:lists`;

export const boardTasksCacheKey = (boardId: string): string => `board:${boardId}:tasks`;

export const invalidateBoardCache = async (boardId: string): Promise<void> => {
  await Promise.all([deleteCache(boardListsCacheKey(boardId)), deleteCache(boardTasksCacheKey(boardId))]);
};

export { redis };

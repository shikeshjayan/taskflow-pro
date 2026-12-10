import { NextFunction, Request, Response } from "express";
import { redis } from "../config/redis";
import { AppError } from "../utills/AppError";

interface RateLimiterOptions {
  windowSec: number;
  maxRequests: number;
  keyPrefix: string;
}

type RateLimitedRequest = Request & {
  user?: {
    _id?: unknown;
  };
};

const getClientIdentifier = (req: RateLimitedRequest): string => {
  const userId = req.user?._id;
  if (userId !== undefined && userId !== null && String(userId).trim().length > 0) {
    return `user:${String(userId)}`;
  }
  return `ip:${req.ip || "unknown"}`;
};

export const createRateLimiter = ({ windowSec, maxRequests, keyPrefix }: RateLimiterOptions) => {
  return async (req: RateLimitedRequest, res: Response, next: NextFunction): Promise<void> => {
    const key = `${keyPrefix}:${getClientIdentifier(req)}`;

    try {
      const currentCount = await redis.incr(key);
      if (currentCount === 1) {
        await redis.expire(key, windowSec);
      }

      let ttlSeconds = await redis.ttl(key);
      if (ttlSeconds < 0) {
        await redis.expire(key, windowSec);
        ttlSeconds = windowSec;
      }

      const remaining = Math.max(0, maxRequests - currentCount);
      res.setHeader("X-RateLimit-Limit", String(maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(remaining));

      if (currentCount > maxRequests) {
        res.setHeader("Retry-After", String(ttlSeconds));
        next(new AppError("Too many requests, please try again later.", 429));
        return;
      }

      next();
    } catch {
      // Fail-open when Redis is unavailable so traffic is not blocked by cache downtime.
      next();
    }
  };
};

export const authRateLimiter = createRateLimiter({
  windowSec: 60,
  maxRequests: 15,
  keyPrefix: "rl:auth",
});

export const apiRateLimiter = createRateLimiter({
  windowSec: 60,
  maxRequests: 100,
  keyPrefix: "rl:api",
});

import expressRateLimit from 'express-rate-limit';

export const rateLimit = (max: number, windowMs: number) =>
    expressRateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        message: { success: false, message: 'Too many requests, please try again later' },
    });
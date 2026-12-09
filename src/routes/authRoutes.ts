import express from 'express';
import { z, ZodError } from 'zod';
import { registerUser, loginUser, logoutUser, getMe, refreshAccessToken } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';
import { authRateLimiter } from '../middleware/rateLimitMiddleware';

const router = express.Router();

const registerSchema = z.object({
    name: z.string().trim().min(2).max(50),
    email: z.string().trim().toLowerCase().email(),
    password: z
        .string()
        .min(8)
        .max(72)
        .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must contain at least 1 letter and 1 number'),
    confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
    message: 'Password and confirm password do not match',
    path: ['confirmPassword'],
});

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1).max(72),
});

const validate = (schema: z.ZodTypeAny) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        req.body = schema.parse(req.body || {});
        next();
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(422).json({
                success: false,
                message: 'Validation failed',
                errors: error.issues.map((issue) => ({
                    path: issue.path.join('.'),
                    message: issue.message,
                })),
            });
        }
        next(error);
    }
};

router.use(authRateLimiter);

router.post('/register', validate(registerSchema), registerUser);
router.post('/login', validate(loginSchema), loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
router.get('/me', protect, getMe);

export default router;

import { Request, Response } from 'express';
import { registerUserService, loginUserService } from '../services/authService';
import { AuthRequest } from "../middleware/authMiddleware";

const sendRefreshTokenCookie = (res: Response, token: string) => {
    res.cookie('refreshToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
};

export const registerUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password, confirmPassword } = req.body;

        if (!name || !email || !password) {
            res.status(400).json({ message: 'Name, email, and password are required.' });
            return;
        }

        if (password !== confirmPassword) {
            res.status(400).json({ message: 'Password and confirm password do not match.' });
            return;
        }

        const { user, accessToken, refreshToken } = await registerUserService({ name, email, password });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        res.status(201).json({ user, accessToken });
    } catch (error: any) {
        res.status(400).json({ message: error.message || 'Registration failed' });
    }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({ message: 'Email and password are required.' });
            return;
        }

        const { user, accessToken, refreshToken } = await loginUserService({ email, password });

        sendRefreshTokenCookie(res, refreshToken);

        res.status(200).json({ user, accessToken });
    } catch (error: any) {
        res.status(401).json({ message: error.message || 'Login failed' });
    }
};

export const logoutUser = (req: Request, res: Response): void => {
    res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
    });
    res.status(200).json({ message: 'Logged out successfully' });
}

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
    res.status(200).json({ user: req.user });
};
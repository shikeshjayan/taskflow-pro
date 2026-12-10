import { Request, Response } from 'express';
import { registerUserService, loginUserService, refreshAccessTokenService, logoutUserService } from '../services/authService';
import { AuthRequest } from "../middleware/authMiddleware";

const sendRefreshTokenCookie = (res: Response, token: string) => {
    res.cookie('refreshToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
};

const getStatus = (error: any): number => {
    if (typeof error?.status === 'number') return error.status;
    return 500;
};

export const registerUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const body = req.body || {};
        const { name, email, password } = body;

        const { user, accessToken, refreshToken } = await registerUserService({ name, email, password });

        sendRefreshTokenCookie(res, refreshToken);

        res.status(201).json({ success: true, data: { user, accessToken } });
    } catch (error: any) {
        const status = getStatus(error);
        res.status(status >= 400 && status < 600 ? status : 500).json({ success: false, message: error?.message || 'Registration failed' });
    }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const body = req.body || {};
        const { email, password } = body;

        const { user, accessToken, refreshToken } = await loginUserService({ email, password });

        sendRefreshTokenCookie(res, refreshToken);

        res.status(200).json({ success: true, data: { user, accessToken } });
    } catch (error: any) {
        const status = getStatus(error);
        res.status(status >= 400 && status < 600 ? status : 500).json({ success: false, message: error?.message || 'Login failed' });
    }
};

export const logoutUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        await logoutUserService(refreshToken);

        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
        });

        res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
    } catch (error: any) {
        const status = getStatus(error);
        res.status(status >= 400 && status < 600 ? status : 500).json({ success: false, message: error?.message || 'Logout failed' });
    }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
    res.status(200).json({ success: true, data: { user: req.user } });
};

export const refreshAccessToken = async (req: Request, res: Response): Promise<void> => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            res.status(401).json({ success: false, message: 'No refresh token provided' });
            return;
        }

        const { accessToken, refreshToken: newRefreshToken } = await refreshAccessTokenService(refreshToken);

        if (newRefreshToken) {
            sendRefreshTokenCookie(res, newRefreshToken);
        }

        res.status(200).json({ success: true, data: { accessToken } });
    } catch (error: any) {
        const status = getStatus(error);
        res.status(status >= 400 && status < 600 ? status : 500).json({ success: false, message: error?.message || 'Could not refresh access token' });
    }
};
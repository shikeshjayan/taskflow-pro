import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByEmail, createUser, findUserById, findUserByIdWithRefreshToken, updateUserRefreshTokenHash } from '../repositories/userRepository';
import { generateToken } from '../utills/generateToken';

const DUMMY_HASH = '$2a$10$abcdefghijklmnopqrstuvabcdefghijklmnopqrstuvabcdefghijklmnop';

interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

interface LoginInput {
    email: string;
    password: string;
}

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const sha256 = (value: string): string => crypto.createHash('sha256').update(value).digest('hex');

export const registerUserService = async ({ name, email, password }: RegisterInput) => {
    const cleanName = name.trim();
    const cleanEmail = normalizeEmail(email);

    const existingUser = await findUserByEmail(cleanEmail);
    if (existingUser) {
        const err: any = new Error('User already exists with this email');
        err.status = 409;
        throw err;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let newUser;
    try {
        newUser = await createUser({ name: cleanName, email: cleanEmail, password: hashedPassword });
    } catch (error: any) {
        if (error?.code === 11000) {
            const err: any = new Error('User already exists with this email');
            err.status = 409;
            throw err;
        }
        throw error;
    }

    const { accessToken, refreshToken } = generateToken(String(newUser._id));
    await updateUserRefreshTokenHash(String(newUser._id), sha256(refreshToken));

    return {
        user: {
            _id: newUser._id,
            name: newUser.name,
            email: newUser.email,
        },
        accessToken,
        refreshToken,
    };
};

export const loginUserService = async ({ email, password }: LoginInput) => {
    const cleanEmail = normalizeEmail(email);
    const user = await findUserByEmail(cleanEmail);

    if (!user) {
        await bcrypt.compare(password, DUMMY_HASH);
        const err: any = new Error('Invalid email or password');
        err.status = 401;
        throw err;
    }

    if (!user.isActive) {
        const err: any = new Error('Account is inactive');
        err.status = 403;
        throw err;
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
        const err: any = new Error('Invalid email or password');
        err.status = 401;
        throw err;
    }

    const { accessToken, refreshToken } = generateToken(String(user._id));
    await updateUserRefreshTokenHash(String(user._id), sha256(refreshToken));

    return {
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
        },
        accessToken,
        refreshToken,
    };
};

export const refreshAccessTokenService = async (refreshToken: string) => {
    if (typeof refreshToken !== 'string' || !refreshToken) {
        const err: any = new Error('No refresh token provided');
        err.status = 401;
        throw err;
    }

    let decoded: { id: string; type?: string };
    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET as string) as { id: string; type?: string };
    } catch (error) {
        const err: any = new Error('Invalid or expired refresh token');
        err.status = 401;
        throw err;
    }

    if (decoded.type !== 'refresh') {
        const err: any = new Error('Invalid token type');
        err.status = 401;
        throw err;
    }

    const user = await findUserByIdWithRefreshToken(decoded.id);
    if (!user) {
        const err: any = new Error('User not found');
        err.status = 401;
        throw err;
    }

    if (!user.isActive) {
        const err: any = new Error('Account is inactive');
        err.status = 403;
        throw err;
    }

    const incomingHash = sha256(refreshToken);
    if (!user.refreshTokenHash || user.refreshTokenHash !== incomingHash) {
        await updateUserRefreshTokenHash(String(user._id), null);
        const err: any = new Error('Invalid or expired refresh token');
        err.status = 401;
        throw err;
    }

    const tokens = generateToken(String(user._id));
    await updateUserRefreshTokenHash(String(user._id), sha256(tokens.refreshToken));

    return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
    };
};

export const logoutUserService = async (refreshToken?: string): Promise<void> => {
    if (typeof refreshToken !== 'string' || !refreshToken) return;
    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET as string) as { id: string; type?: string };
        if (decoded.type !== 'refresh') return;
        await updateUserRefreshTokenHash(decoded.id, null);
    } catch {
        return;
    }
};
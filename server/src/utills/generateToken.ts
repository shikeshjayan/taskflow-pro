import crypto from 'crypto';
import jwt from 'jsonwebtoken';

if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be defined');
}

const generateToken = (userId: string) => {
    if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
        throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be defined');
    }

    const accessToken = jwt.sign({ id: userId, type: 'access' }, process.env.JWT_SECRET as string, {
        expiresIn: '15m',
    });

    const jti = crypto.randomUUID();
    const refreshToken = jwt.sign({ id: userId, type: 'refresh', jti }, process.env.JWT_REFRESH_SECRET as string, {
        expiresIn: '7d',
    });

    return { accessToken, refreshToken };
};

export { generateToken };
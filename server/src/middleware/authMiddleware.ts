import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { findUserById } from '../repositories/userRepository';
import { IUser } from '../models/User';

export interface AuthRequest extends Request {
    user?: IUser;
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        let token: string | undefined;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
            return;
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string; type?: string };

        if (decoded.type !== 'access') {
            res.status(401).json({ success: false, message: 'Invalid token type' });
            return;
        }

        const user = await findUserById(decoded.id);

        if (!user) {
            res.status(401).json({ success: false, message: 'User not found' });
            return;
        }

        if (!user.isActive) {
            res.status(403).json({ success: false, message: 'Account is inactive' });
            return;
        }

        req.user = user;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: 'Not authorized, token invalid or expired' });
    }
};
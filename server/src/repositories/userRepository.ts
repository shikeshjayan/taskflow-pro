import User, { IUser } from '../models/User';

export const findUserByEmail = async (email: string): Promise<IUser | null> => {
    if (typeof email !== 'string') return null;
    return await User.findOne({ email }).select('+password');
};

export const createUser = async (userData: Partial<IUser>): Promise<IUser> => {
    const user = new User(userData);
    return await user.save();
};

export const findUserById = async (id: string): Promise<IUser | null> => {
    if (typeof id !== 'string') return null;
    return await User.findById(id).select('-password');
};

export const findUserByIdWithRefreshToken = async (id: string): Promise<IUser | null> => {
    if (typeof id !== 'string') return null;
    return await User.findById(id).select('+refreshTokenHash');
};

export const updateUserRefreshTokenHash = async (id: string, hash: string | null): Promise<void> => {
    if (typeof id !== 'string') return;
    await User.findByIdAndUpdate(id, { refreshTokenHash: hash });
};
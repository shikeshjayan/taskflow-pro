import bcrypt from 'bcryptjs';
import { findUserByEmail, createUser } from '../repositories/userRepository';
import { generateToken } from '../utills/generateToken';

interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

interface loginInput {
    email: string;
    password: string;
}

export const registerUserService = async ({ name, email, password }: RegisterInput) => {
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
        throw new Error('User already exists with this email');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await createUser({ name, email, password: hashedPassword });

    const { accessToken, refreshToken } = generateToken(String(newUser._id));

    return {
        user: {
            _id: newUser._id,
            name: newUser.name,
            email: newUser.email,
        },
        accessToken,
        refreshToken
    }
}

export const loginUserService = async ({ email, password }: loginInput) => {
    const user = await findUserByEmail(email);
    if (!user) {
        throw new Error('Invalid email or password');
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
        throw new Error('Invalid email or password');
    }

    const { accessToken, refreshToken } = generateToken(String(user._id));

    return {
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
        },
        accessToken,
        refreshToken
    };

}
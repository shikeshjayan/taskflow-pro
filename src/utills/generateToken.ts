import jwt from 'jsonwebtoken';

const generateToken = (userId: string) => {
    const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET as string, {
        expiresIn: '15m',
    });

    const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET as string, {
        expiresIn: '7d',
    });

    return { accessToken, refreshToken };
}

export { generateToken };
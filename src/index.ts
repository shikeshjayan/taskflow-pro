import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db";
<<<<<<< Updated upstream
=======
import { initSocket } from "./config/socket";
import { initRedis } from "./config/redis";
>>>>>>> Stashed changes
import authRoutes from "./routes/authRoutes";
import workspaceRoutes from "./routes/workspaceRoutes";
import boardRoutes from "./routes/boardRoutes";
import listRoutes from "./routes/listRoutes";
import taskRoutes from "./routes/taskRoutes";
import { apiRateLimiter } from "./middleware/rateLimitMiddleware";

if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be defined');
}

connectDB();
void initRedis();

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

<<<<<<< Updated upstream
=======
initSocket(httpServer);

app.use("/api", apiRateLimiter);
>>>>>>> Stashed changes
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/lists", listRoutes);
app.use("/api/tasks", taskRoutes);
app.get("/", (req: Request, res: Response) => {
  res.send("TaskFlow API is running with TypeScript!");
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ success: false, message: 'Malformed JSON payload' });
    }
    if (err?.name === 'ValidationError') {
        return res.status(422).json({
            success: false,
            message: 'Validation failed',
            errors: Object.values(err.errors || {}).map((e: any) => ({ path: e.path, message: e.message })),
        });
    }

    // Services throw AppError (or any error with a numeric `status`).
    const status =
        typeof err?.status === 'number' && err.status >= 400 && err.status < 600
            ? err.status
            : 500;

    res.status(status).json({
        success: false,
        // Never leak raw internal/DB error messages to clients.
        message: status >= 500 ? 'Internal server error' : err?.message || 'Request failed',
    });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

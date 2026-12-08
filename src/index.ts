import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db";
import authRoutes from "./routes/authRoutes";
import workspaceRoutes from "./routes/workspaceRoutes";
import boardRoutes from "./routes/boardRoutes";
import listRoutes from "./routes/listRoutes";
import taskRoutes from "./routes/taskRoutes";

if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
  throw new Error("JWT_SECRET and JWT_REFRESH_SECRET must be defined");
}

connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

app.set("trust proxy", 1);
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/lists", listRoutes);
app.use("/api/tasks", taskRoutes);

app.get("/", (_req: Request, res: Response) => {
  res.send("TaskFlow API is running with TypeScript!");
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ success: false, message: "Malformed JSON payload" });
  }

  const maybeValidation = err as { name?: string; errors?: Record<string, { path?: string; message?: string }> };
  if (maybeValidation?.name === "ValidationError") {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: Object.values(maybeValidation.errors || {}).map((e) => ({ path: e.path, message: e.message })),
    });
  }

  // Services throw AppError (or any error with a numeric `status`).
  const maybeStatus = err as { status?: unknown; message?: unknown };
  const status =
    typeof maybeStatus?.status === "number" && maybeStatus.status >= 400 && maybeStatus.status < 600
      ? maybeStatus.status
      : 500;

  res.status(status).json({
    success: false,
    // Never leak raw internal/DB error messages to clients.
    message: status >= 500 ? "Internal server error" : String(maybeStatus?.message || "Request failed"),
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

import mongoose from "mongoose";
import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema, z } from "zod";

export const commentBodySchema = z.object({
  content: z.string().trim().min(1),
});

export const validate =
  (schema: ZodSchema) => (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body || {});
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(422).json({
          success: false,
          message: "Validation failed",
          errors: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
      }
      next(error);
    }
  };

const paramLabels: Record<string, string> = {
  taskId: "task id",
  commentId: "comment id",
};

export const validateObjectIdParam =
  (paramName: string) => (req: Request, res: Response, next: NextFunction) => {
    const value = req.params[paramName];
    if (!mongoose.isValidObjectId(value)) {
      const label = paramLabels[paramName] ?? "id";
      return res.status(400).json({ success: false, message: `Invalid ${label}` });
    }
    next();
  };

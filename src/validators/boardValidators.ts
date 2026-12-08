import mongoose from "mongoose";
import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema, z } from "zod";

export const createBoardSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().optional(),
  workspaceId: z
    .string()
    .min(1)
    .refine((value) => mongoose.isValidObjectId(value), {
      message: "Invalid workspace id",
    }),
  background: z.string().optional(),
});

export const updateBoardSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    background: z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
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

// Reject non-ObjectId params early so Mongoose never throws a CastError.
export const validateObjectIdParam =
  (paramName: string) => (req: Request, res: Response, next: NextFunction) => {
    const value = req.params[paramName];
    if (!mongoose.isValidObjectId(value)) {
      const label = paramName === "workspaceId" ? "workspace id" : "board id";
      return res.status(400).json({ success: false, message: `Invalid ${label}` });
    }
    next();
  };

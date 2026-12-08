import mongoose from "mongoose";
import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema, z } from "zod";

export const createListSchema = z.object({
  title: z.string().trim().min(1),
  boardId: z
    .string()
    .min(1)
    .refine((value) => mongoose.isValidObjectId(value), "Invalid boardId"),
});

export const updateListSchema = z
  .object({
    title: z.string().trim().min(1),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const reorderListsSchema = z.object({
  boardId: z
    .string()
    .min(1)
    .refine((value) => mongoose.isValidObjectId(value), "Invalid boardId"),
  orderedListIds: z
    .array(
      z
        .string()
        .min(1)
        .refine((value) => mongoose.isValidObjectId(value), "Invalid list id")
    )
    .min(1),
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
      const label = paramName === "boardId" ? "board id" : "list id";
      return res.status(400).json({ success: false, message: `Invalid ${label}` });
    }
    next();
  };

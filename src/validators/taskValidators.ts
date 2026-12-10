import mongoose from "mongoose";
import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema, z } from "zod";

const objectIdSchema = (message: string) =>
  z
    .string()
    .min(1)
    .refine((value) => mongoose.isValidObjectId(value), { message });

export const createTaskSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().optional(),
  listId: objectIdSchema("Invalid list id"),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).optional(),
  dueDate: z.string().datetime().optional(),
  labels: z.array(z.string().trim().min(1)).optional(),
  assignees: z.array(objectIdSchema("Invalid assignee id")).optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().optional(),
    priority: z.enum(["Low", "Medium", "High", "Urgent"]).optional(),
    dueDate: z.string().datetime().nullable().optional(),
    labels: z.array(z.string().trim().min(1)).optional(),
    assignees: z.array(objectIdSchema("Invalid assignee id")).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const moveTaskSchema = z.object({
  targetListId: objectIdSchema("Invalid target list id"),
  newPosition: z.number().int().min(0),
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
  id: "task id",
  taskId: "task id",
  commentId: "comment id",
  listId: "list id",
  boardId: "board id",
};

// Reject non-ObjectId params early so Mongoose never throws a CastError.
export const validateObjectIdParam =
  (paramName: string) => (req: Request, res: Response, next: NextFunction) => {
    const value = req.params[paramName];
    if (!mongoose.isValidObjectId(value)) {
      const label = paramLabels[paramName] ?? "id";
      return res.status(400).json({ success: false, message: `Invalid ${label}` });
    }
    next();
  };

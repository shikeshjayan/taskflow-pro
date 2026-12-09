import { NextFunction, Response } from "express";
import {
  createTaskService,
  deleteTaskService,
  getTaskByIdService,
  getTasksByBoardService,
  moveTaskService,
  updateTaskService,
} from "../services/taskService";
import { AuthRequest } from "../middleware/authMiddleware";
import { AppError } from "../utills/AppError";
import { TaskPriority } from "../models/Task";

const getUserId = (req: AuthRequest): string => {
  const userId = req.user?._id;
  if (!userId) {
    // `protect` runs first, so this only fires if a route is mounted without it.
    throw new AppError("Not authorized", 401);
  }
  return String(userId);
};

export const createTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, description, listId, priority, dueDate, labels, assignees } = req.body as {
      title: string;
      description?: string;
      listId: string;
      priority?: TaskPriority;
      dueDate?: string;
      labels?: string[];
      assignees?: string[];
    };
    const userId = getUserId(req);
    const task = await createTaskService(
      { title, description, listId, priority, dueDate, labels, assignees },
      userId
    );

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const getTasksByBoard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const boardId = String(req.params.boardId);
    const userId = getUserId(req);
    const tasks = await getTasksByBoardService(boardId, userId);

    res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.id);
    const userId = getUserId(req);
    const task = await getTaskByIdService(taskId, userId);

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.id);
    const userId = getUserId(req);
    const { title, description, priority, dueDate, labels, assignees } = req.body as {
      title?: string;
      description?: string;
      priority?: TaskPriority;
      dueDate?: string | null;
      labels?: string[];
      assignees?: string[];
    };
    const task = await updateTaskService(taskId, userId, {
      title,
      description,
      priority,
      dueDate,
      labels,
      assignees,
    });

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const moveTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.id);
    const userId = getUserId(req);
    const { targetListId, newPosition } = req.body as {
      targetListId: string;
      newPosition: number;
    };
    const task = await moveTaskService(taskId, userId, { targetListId, newPosition });

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.id);
    const userId = getUserId(req);
    await deleteTaskService(taskId, userId);

    res.status(200).json({ success: true, message: "Task deleted successfully" });
  } catch (error) {
    next(error);
  }
};

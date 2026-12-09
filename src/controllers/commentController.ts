import { NextFunction, Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { AppError } from "../utills/AppError";
import {
  addCommentService,
  deleteCommentService,
  getTaskCommentsService,
  updateCommentService,
} from "../services/commentService";
import { getTaskActivitiesService } from "../services/activityService";

const getUserId = (req: AuthRequest): string => {
  const userId = req.user?._id;
  if (!userId) {
    // `protect` runs first, so this only fires if a route is mounted without it.
    throw new AppError("Not authorized", 401);
  }
  return String(userId);
};

export const addComment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.taskId);
    const userId = getUserId(req);
    const { content } = req.body as { content: string };
    const comment = await addCommentService(taskId, userId, content);

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

export const getTaskComments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.taskId);
    const userId = getUserId(req);
    const comments = await getTaskCommentsService(taskId, userId);

    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    next(error);
  }
};

export const updateComment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const commentId = String(req.params.commentId);
    const userId = getUserId(req);
    const { content } = req.body as { content: string };
    const comment = await updateCommentService(commentId, userId, content);

    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const commentId = String(req.params.commentId);
    const userId = getUserId(req);
    await deleteCommentService(commentId, userId);

    res.status(200).json({ success: true, message: "Comment deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const getTaskActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const taskId = String(req.params.taskId);
    const userId = getUserId(req);
    const activities = await getTaskActivitiesService(taskId, userId);

    res.status(200).json({ success: true, data: activities });
  } catch (error) {
    next(error);
  }
};

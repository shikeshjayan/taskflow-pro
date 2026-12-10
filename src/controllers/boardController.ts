import { NextFunction, Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import {
  createBoardService,
  deleteBoardService,
  getBoardByIdService,
  getBoardsByWorkspaceService,
  updateBoardService,
} from "../services/boardService";
import { AppError } from "../utills/AppError";

interface CreateBoardBody {
  title: string;
  description?: string;
  workspaceId: string;
  background?: string;
}

interface UpdateBoardBody {
  title?: string;
  description?: string;
  background?: string;
}

const getUserId = (req: AuthRequest): string => {
  const userId = req.user?._id;
  if (!userId) {
    // `protect` runs first, so this only fires if a route is mounted without it.
    throw new AppError("Not authorized", 401);
  }
  return String(userId);
};

export const createBoard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, description, workspaceId, background } = req.body as CreateBoardBody;
    const userId = getUserId(req);

    const board = await createBoardService({
      title,
      description,
      workspaceId,
      background,
      userId,
    });

    res.status(201).json({ success: true, data: board });
  } catch (error) {
    next(error);
  }
};

export const getBoardsByWorkspace = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const workspaceId = String(req.params.workspaceId);
    const userId = getUserId(req);

    const boards = await getBoardsByWorkspaceService(workspaceId, userId);
    res.status(200).json({ success: true, data: boards });
  } catch (error) {
    next(error);
  }
};

export const getBoardById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const boardId = String(req.params.id);
    const userId = getUserId(req);

    const board = await getBoardByIdService(boardId, userId);
    res.status(200).json({ success: true, data: board });
  } catch (error) {
    next(error);
  }
};

export const updateBoard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const boardId = String(req.params.id);
    const userId = getUserId(req);
    const updateData = req.body as UpdateBoardBody;

    const board = await updateBoardService(boardId, userId, updateData);
    res.status(200).json({ success: true, data: board });
  } catch (error) {
    next(error);
  }
};

export const deleteBoard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const boardId = String(req.params.id);
    const userId = getUserId(req);

    await deleteBoardService(boardId, userId);
    res.status(200).json({ success: true, message: "Board deleted successfully" });
  } catch (error) {
    next(error);
  }
};

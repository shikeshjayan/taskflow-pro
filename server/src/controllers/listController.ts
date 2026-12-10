import { NextFunction, Response } from "express";
import {
  createListService,
  deleteListService,
  getListsByBoardService,
  reorderListsService,
  updateListService,
} from "../services/listService";
import { AuthRequest } from "../middleware/authMiddleware";
import { AppError } from "../utills/AppError";

const getUserId = (req: AuthRequest): string => {
  const userId = req.user?._id;
  if (!userId) {
    // `protect` runs first, so this only fires if a route is mounted without it.
    throw new AppError("Not authorized", 401);
  }
  return String(userId);
};

export const createList = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, boardId } = req.body as { title: string; boardId: string };
    const userId = getUserId(req);
    const list = await createListService({ title, boardId, userId });

    res.status(201).json({ success: true, data: list });
  } catch (error) {
    next(error);
  }
};

export const getListsByBoard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const boardId = String(req.params.boardId);
    const userId = getUserId(req);
    const lists = await getListsByBoardService(boardId, userId);

    res.status(200).json({ success: true, data: lists });
  } catch (error) {
    next(error);
  }
};

export const reorderLists = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { boardId, orderedListIds } = req.body as { boardId: string; orderedListIds: string[] };
    const userId = getUserId(req);
    const lists = await reorderListsService(boardId, userId, orderedListIds);

    res.status(200).json({ success: true, data: lists });
  } catch (error) {
    next(error);
  }
};

export const updateList = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const listId = String(req.params.id);
    const userId = getUserId(req);
    const { title } = req.body as { title: string };
    const list = await updateListService(listId, userId, { title });

    res.status(200).json({ success: true, data: list });
  } catch (error) {
    next(error);
  }
};

export const deleteList = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const listId = String(req.params.id);
    const userId = getUserId(req);
    await deleteListService(listId, userId);

    res.status(200).json({ success: true, message: "List deleted successfully" });
  } catch (error) {
    next(error);
  }
};

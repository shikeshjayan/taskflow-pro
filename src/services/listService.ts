import mongoose from "mongoose";
import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import {
  bulkUpdateListPositionsRepo,
  countListsByBoardRepo,
  createListRepo,
  deleteListByIdRepo,
  findListByIdRepo,
  findListsByBoardRepo,
  updateListByIdRepo,
} from "../repositories/listRepository";
import { deleteTasksByListRepo, findTasksByListRepo } from "../repositories/taskRepository";
import { deleteCommentsByTaskRepo } from "../repositories/commentRepository";
import { deleteActivitiesByTaskRepo } from "../repositories/activityRepository";
import { AppError } from "../utills/AppError";
import { IWorkspace } from "../models/Workspace";
import { deleteTasksByListRepo, findTasksByListRepo } from "../repositories/taskRepository";
import { deleteCommentsByTaskRepo } from "../repositories/commentRepository";
import { deleteActivitiesByTaskRepo } from "../repositories/activityRepository";

interface CreateListInput {
  title: string;
  boardId: string;
  userId: string;
}

interface UpdateListInput {
  title: string;
}

const getMemberId = (user: unknown): string => {
  if (!user) return "";
  if (typeof user === "object" && user !== null && "_id" in (user as Record<string, unknown>)) {
    return String((user as { _id: unknown })._id);
  }
  return String(user);
};

const isMemberOfWorkspace = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member) => getMemberId(member.user as unknown) === userId);
};

const assertBoardAccess = async (boardId: string, userId: string) => {
  const board = await findBoardByIdRepo(boardId);
  if (!board) {
    throw new AppError("Board not found", 404);
  }

  const workspace = await findWorkspaceByIdRepo(String(board.workspace));
  if (!workspace) {
    throw new AppError("Workspace not found", 404);
  }

  if (!isMemberOfWorkspace(workspace, userId)) {
    throw new AppError("You are not a member of this workspace", 403);
  }

  return { board, workspace };
};

export const createListService = async ({ title, boardId, userId }: CreateListInput) => {
  await assertBoardAccess(boardId, userId);

  const position = await countListsByBoardRepo(boardId);
  const list = await createListRepo({
    title,
    board: new mongoose.Types.ObjectId(boardId),
    position,
    createdBy: new mongoose.Types.ObjectId(userId),
  });

  await invalidateBoardCache(boardId);
  return list;
};

export const getListsByBoardService = async (boardId: string, userId: string) => {
  await assertBoardAccess(boardId, userId);

  const cacheKey = boardListsCacheKey(boardId);
  const cachedLists = await getCache<Awaited<ReturnType<typeof findListsByBoardRepo>>>(cacheKey);
  if (cachedLists) {
    return cachedLists;
  }

  const lists = await findListsByBoardRepo(boardId);
  await setCache(cacheKey, lists);
  return lists;
};

export const updateListService = async (
  listId: string,
  userId: string,
  { title }: UpdateListInput
) => {
  const list = await findListByIdRepo(listId);
  if (!list) {
    throw new AppError("List not found", 404);
  }

  await assertBoardAccess(String(list.board), userId);

  const updatedList = await updateListByIdRepo(listId, { title });
  if (!updatedList) {
    throw new AppError("List not found", 404);
  }

  await invalidateBoardCache(String(updatedList.board));
  return updatedList;
};

export const reorderListsService = async (
  boardId: string,
  userId: string,
  orderedListIds: string[]
) => {
  await assertBoardAccess(boardId, userId);

  const existingLists = await findListsByBoardRepo(boardId);
  const existingIds = existingLists.map((list) => String(list._id));

  if (existingIds.length !== orderedListIds.length) {
    throw new AppError("orderedListIds must include every list in the board exactly once", 400);
  }

  const uniqueIds = new Set(orderedListIds);
  if (uniqueIds.size !== orderedListIds.length) {
    throw new AppError("orderedListIds must not contain duplicates", 400);
  }

  const existingIdSet = new Set(existingIds);
  const allBelongToBoard = orderedListIds.every((id) => existingIdSet.has(id));
  if (!allBelongToBoard) {
    throw new AppError("All orderedListIds must belong to the specified board", 400);
  }

  await bulkUpdateListPositionsRepo(
    orderedListIds.map((listId, index) => ({ listId, position: index }))
  );

  const lists = await findListsByBoardRepo(boardId);
  await invalidateBoardCache(boardId);
  return lists;
};

export const deleteListService = async (listId: string, userId: string) => {
  const list = await findListByIdRepo(listId);
  if (!list) {
    throw new AppError("List not found", 404);
  }

  const boardId = String(list.board);
  await assertBoardAccess(boardId, userId);

  const tasks = await findTasksByListRepo(listId);
  const taskIds = tasks.map((task) => String(task._id));
  await deleteCommentsByTaskRepo(taskIds);
  await deleteActivitiesByTaskRepo(taskIds);
  await deleteTasksByListRepo(listId);

  const deleted = await deleteListByIdRepo(listId);
  if (!deleted) {
    throw new AppError("List not found", 404);
  }

  const remainingLists = await findListsByBoardRepo(boardId);
  await bulkUpdateListPositionsRepo(
    remainingLists.map((remainingList, index) => ({ listId: String(remainingList._id), position: index }))
  );

  await invalidateBoardCache(boardId);
  return deleted;
};

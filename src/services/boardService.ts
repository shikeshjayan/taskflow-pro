import mongoose from "mongoose";
import {
  createBoardRepo,
  deleteBoardByIdRepo,
  findBoardByIdRepo,
  findBoardsByWorkspaceRepo,
  updateBoardByIdRepo,
} from "../repositories/boardRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { AppError } from "../utills/AppError";
import { IWorkspace } from "../models/Workspace";
import { deleteListsByBoardRepo } from "../repositories/listRepository";
import { deleteTasksByBoardRepo } from "../repositories/taskRepository";
import { deleteCommentsByBoardRepo } from "../repositories/commentRepository";
import { deleteActivitiesByBoardRepo } from "../repositories/activityRepository";

interface CreateBoardInput {
  title: string;
  description?: string;
  workspaceId: string;
  background?: string;
  userId: string;
}

interface UpdateBoardInput {
  title?: string;
  description?: string;
  background?: string;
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

const isWorkspaceAdmin = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member) => {
    return getMemberId(member.user as unknown) === userId && member.role === "Admin";
  });
};

const getWorkspaceOrThrow = async (workspaceId: string) => {
  const workspace = await findWorkspaceByIdRepo(workspaceId);
  if (!workspace) {
    throw new AppError("Workspace not found", 404);
  }
  return workspace;
};

const assertWorkspaceMembership = (workspace: IWorkspace, userId: string) => {
  if (!isMemberOfWorkspace(workspace, userId)) {
    throw new AppError("You are not a member of this workspace", 403);
  }
};

export const createBoardService = async ({
  title,
  description,
  workspaceId,
  background,
  userId,
}: CreateBoardInput) => {
  const workspace = await getWorkspaceOrThrow(workspaceId);
  assertWorkspaceMembership(workspace, userId);

  return await createBoardRepo({
    title,
    description,
    workspace: new mongoose.Types.ObjectId(workspaceId),
    createdBy: new mongoose.Types.ObjectId(userId),
    background,
  });
};

export const getBoardsByWorkspaceService = async (workspaceId: string, userId: string) => {
  const workspace = await getWorkspaceOrThrow(workspaceId);
  assertWorkspaceMembership(workspace, userId);
  return await findBoardsByWorkspaceRepo(workspaceId);
};

export const getBoardByIdService = async (boardId: string, userId: string) => {
  const board = await findBoardByIdRepo(boardId);
  if (!board) {
    throw new AppError("Board not found", 404);
  }

  const workspace = await getWorkspaceOrThrow(String(board.workspace));
  assertWorkspaceMembership(workspace, userId);
  return board;
};

export const updateBoardService = async (
  boardId: string,
  userId: string,
  updateData: UpdateBoardInput
) => {
  const board = await findBoardByIdRepo(boardId);
  if (!board) {
    throw new AppError("Board not found", 404);
  }

  const workspace = await getWorkspaceOrThrow(String(board.workspace));
  assertWorkspaceMembership(workspace, userId);

  const updatedBoard = await updateBoardByIdRepo(boardId, updateData);
  if (!updatedBoard) {
    throw new AppError("Board not found", 404);
  }

  return updatedBoard;
};

export const deleteBoardService = async (boardId: string, userId: string) => {
  const board = await findBoardByIdRepo(boardId);
  if (!board) {
    throw new AppError("Board not found", 404);
  }

  const workspace = await getWorkspaceOrThrow(String(board.workspace));
  assertWorkspaceMembership(workspace, userId);

  const isCreator = String(board.createdBy) === userId;
  const isAdmin = isWorkspaceAdmin(workspace, userId);
  if (!isCreator && !isAdmin) {
    throw new AppError("Only the board creator or a workspace Admin can delete this board", 403);
  }

  await deleteCommentsByBoardRepo(boardId);
  await deleteActivitiesByBoardRepo(boardId);
  await deleteTasksByBoardRepo(boardId);
  await deleteListsByBoardRepo(boardId);

  const deleted = await deleteBoardByIdRepo(boardId);
  if (!deleted) {
    throw new AppError("Board not found", 404);
  }
};

import mongoose from "mongoose";
import {
  createBoardRepo,
  deleteBoardByIdRepo,
  findBoardByIdRepo,
  findBoardsByWorkspaceRepo,
  updateBoardByIdRepo,
  UpdateBoardRepoInput,
} from "../repositories/boardRepository";
import { deleteListsByBoardRepo } from "../repositories/listRepository";
import { deleteTasksByBoardRepo } from "../repositories/taskRepository";
import { deleteCommentsByBoardRepo } from "../repositories/commentRepository";
import { deleteActivitiesByBoardRepo } from "../repositories/activityRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { AppError } from "../utills/AppError";
import { IWorkspace, IWorkspaceMember } from "../models/Workspace";
import { IBoard } from "../models/Board";

interface CreateBoardInput {
  title: string;
  description?: string;
  workspaceId: string;
  background?: string;
  userId: string;
}

const isMemberOfWorkspace = (
  workspace: IWorkspace,
  userId: string
): boolean => {
  return workspace.members.some((member: IWorkspaceMember) => {
    const memberUser = member.user as unknown;
    if (!memberUser) return false;
    if (typeof memberUser === "object" && memberUser !== null && "_id" in (memberUser as Record<string, unknown>)) {
      return String((memberUser as { _id: unknown })._id) === userId;
    }
    return String(memberUser) === userId;
  });
};

const getWorkspaceOrThrow = async (workspaceId: string): Promise<IWorkspace> => {
  const workspace = await findWorkspaceByIdRepo(workspaceId);
  if (!workspace) {
    throw new AppError("Workspace not found", 404);
  }
  return workspace;
};

const assertWorkspaceMembership = (workspace: IWorkspace, userId: string): void => {
  if (!isMemberOfWorkspace(workspace, userId)) {
    throw new AppError("You are not a member of this workspace", 403);
  }
};

const isWorkspaceAdmin = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member: IWorkspaceMember) => {
    const memberUser = member.user as unknown;
    let memberId = "";
    if (!memberUser) return false;
    if (typeof memberUser === "object" && memberUser !== null && "_id" in (memberUser as Record<string, unknown>)) {
      memberId = String((memberUser as { _id: unknown })._id);
    } else {
      memberId = String(memberUser);
    }
    return memberId === userId && member.role === "Admin";
  });
};

export const createBoardService = async ({
  title,
  description,
  workspaceId,
  background,
  userId,
}: CreateBoardInput): Promise<IBoard> => {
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

export const getBoardsByWorkspaceService = async (
  workspaceId: string,
  userId: string
): Promise<IBoard[]> => {
  const workspace = await getWorkspaceOrThrow(workspaceId);
  assertWorkspaceMembership(workspace, userId);
  return await findBoardsByWorkspaceRepo(workspaceId);
};

export const getBoardByIdService = async (
  boardId: string,
  userId: string
): Promise<IBoard> => {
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
  updateData: UpdateBoardRepoInput
): Promise<IBoard> => {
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

export const deleteBoardService = async (
  boardId: string,
  userId: string
): Promise<void> => {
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

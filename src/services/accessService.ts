import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { AppError } from "../utills/AppError";
import { IWorkspace } from "../models/Workspace";

const getMemberId = (user: unknown): string => {
  if (!user) return "";
  if (typeof user === "object" && user !== null && "_id" in (user as Record<string, unknown>)) {
    return String((user as { _id: unknown })._id);
  }
  return String(user);
};

export const isMemberOfWorkspace = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member) => getMemberId(member.user as unknown) === userId);
};

export const isWorkspaceAdmin = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member) => {
    return getMemberId(member.user as unknown) === userId && member.role === "Admin";
  });
};

export const assertBoardAccess = async (boardId: string, userId: string) => {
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

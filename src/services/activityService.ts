import mongoose from "mongoose";
import { IActivity } from "../models/Activity";
import { IWorkspace } from "../models/Workspace";
import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { findTaskByIdRepo } from "../repositories/taskRepository";
import { createActivityRepo, findActivitiesByTaskRepo } from "../repositories/activityRepository";
import { AppError } from "../utills/AppError";

interface LogActivityInput {
  taskId: string;
  boardId: string;
  actorId: string;
  action: string;
  details: string;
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

export const logActivityService = async ({
  taskId,
  boardId,
  actorId,
  action,
  details,
}: LogActivityInput): Promise<void> => {
  await createActivityRepo({
    task: new mongoose.Types.ObjectId(taskId),
    board: new mongoose.Types.ObjectId(boardId),
    actor: new mongoose.Types.ObjectId(actorId),
    action,
    details,
  });
};

export const getTaskActivitiesService = async (
  taskId: string,
  userId: string
): Promise<IActivity[]> => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  await assertBoardAccess(String(task.board), userId);

  return await findActivitiesByTaskRepo(taskId);
};

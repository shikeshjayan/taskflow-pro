import mongoose from "mongoose";
import { IComment } from "../models/Comment";
import { IWorkspace } from "../models/Workspace";
import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { findTaskByIdRepo } from "../repositories/taskRepository";
import {
  createCommentRepo,
  deleteCommentByIdRepo,
  findCommentByIdPopulatedRepo,
  findCommentByIdRepo,
  findCommentsByTaskRepo,
  updateCommentByIdRepo,
} from "../repositories/commentRepository";
import { logActivityService } from "./activityService";
import { AppError } from "../utills/AppError";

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

const assertTaskAccess = async (taskId: string, userId: string) => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  const { workspace } = await assertBoardAccess(String(task.board), userId);
  return { task, workspace };
};

export const addCommentService = async (
  taskId: string,
  userId: string,
  content: string
): Promise<IComment> => {
  const { task } = await assertTaskAccess(taskId, userId);

  const comment = await createCommentRepo({
    content,
    task: new mongoose.Types.ObjectId(String(task._id)),
    board: new mongoose.Types.ObjectId(String(task.board)),
    author: new mongoose.Types.ObjectId(userId),
  });

  await logActivityService({
    taskId: String(task._id),
    boardId: String(task.board),
    actorId: userId,
    action: "COMMENT_ADDED",
    details: "added a comment",
  }).catch(async (error: unknown) => {
    // Keep the comment and its required activity log consistent: if the log
    // write fails, drop the just-created comment so a retry cannot duplicate it.
    await deleteCommentByIdRepo(String(comment._id));
    throw error;
  });

  const populatedComment = await findCommentByIdPopulatedRepo(String(comment._id));
  if (!populatedComment) {
    throw new AppError("Comment not found", 404);
  }

  return populatedComment;
};

export const getTaskCommentsService = async (
  taskId: string,
  userId: string
): Promise<IComment[]> => {
  await assertTaskAccess(taskId, userId);
  return await findCommentsByTaskRepo(taskId);
};

export const updateCommentService = async (
  commentId: string,
  userId: string,
  content: string
): Promise<IComment> => {
  const comment = await findCommentByIdRepo(commentId);
  if (!comment) {
    throw new AppError("Comment not found", 404);
  }

  await assertBoardAccess(String(comment.board), userId);

  if (String(comment.author) !== userId) {
    throw new AppError("Only the comment author can edit this comment", 403);
  }

  const updatedComment = await updateCommentByIdRepo(commentId, content);
  if (!updatedComment) {
    throw new AppError("Comment not found", 404);
  }

  return updatedComment;
};

export const deleteCommentService = async (
  commentId: string,
  userId: string
): Promise<void> => {
  const comment = await findCommentByIdRepo(commentId);
  if (!comment) {
    throw new AppError("Comment not found", 404);
  }

  const { workspace } = await assertBoardAccess(String(comment.board), userId);

  const isAuthor = String(comment.author) === userId;
  if (!isAuthor && !isWorkspaceAdmin(workspace, userId)) {
    throw new AppError("Only the comment author or a workspace Admin can delete this comment", 403);
  }

  const deletedComment = await deleteCommentByIdRepo(commentId);
  if (!deletedComment) {
    throw new AppError("Comment not found", 404);
  }
};

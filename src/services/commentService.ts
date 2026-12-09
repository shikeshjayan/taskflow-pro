import mongoose from "mongoose";
import { IComment } from "../models/Comment";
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
import { assertBoardAccess, isWorkspaceAdmin } from "./accessService";
import { AppError } from "../utills/AppError";
import { emitBoardEvent } from "../config/socket";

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

  emitBoardEvent(String(task.board), "comment:added", {
    taskId: String(task._id),
    comment: populatedComment,
  });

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

  emitBoardEvent(String(updatedComment.board), "comment:updated", {
    taskId: String(updatedComment.task),
    comment: updatedComment,
  });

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

  emitBoardEvent(String(comment.board), "comment:deleted", {
    taskId: String(comment.task),
    commentId,
  });
};

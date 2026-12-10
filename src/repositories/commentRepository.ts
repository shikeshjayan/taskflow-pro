import { DeleteResult } from "mongoose";
import Comment, { IComment } from "../models/Comment";

export interface CreateCommentRepoInput {
  content: string;
  task: IComment["task"];
  board: IComment["board"];
  author: IComment["author"];
}

const toEmptyDeleteResult = (): DeleteResult => ({ acknowledged: true, deletedCount: 0 });

export const createCommentRepo = async (data: CreateCommentRepoInput) => {
  const comment = new Comment(data);
  return await comment.save();
};

export const findCommentsByTaskRepo = async (taskId: string) => {
  return await Comment.find({ task: taskId })
    .populate("author", "name email")
    .sort({ createdAt: 1 });
};

export const findCommentByIdRepo = async (commentId: string) => {
  return await Comment.findById(commentId);
};

export const findCommentByIdPopulatedRepo = async (commentId: string) => {
  return await Comment.findById(commentId).populate("author", "name email");
};

export const updateCommentByIdRepo = async (commentId: string, content: string) => {
  return await Comment.findByIdAndUpdate(commentId, { content }, { new: true, runValidators: true })
    .populate("author", "name email");
};

export const deleteCommentByIdRepo = async (commentId: string) => {
  return await Comment.findByIdAndDelete(commentId);
};

export const deleteCommentsByTaskRepo = async (
  taskId: string | string[]
): Promise<DeleteResult> => {
  const taskIds = Array.isArray(taskId) ? taskId : [taskId];
  if (taskIds.length === 0) {
    return toEmptyDeleteResult();
  }

  return await Comment.deleteMany({ task: { $in: taskIds } });
};

export const deleteCommentsByBoardRepo = async (boardId: string): Promise<DeleteResult> => {
  return await Comment.deleteMany({ board: boardId });
};

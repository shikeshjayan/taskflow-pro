import Comment, { IComment } from "../models/Comment";

export interface CreateCommentRepoInput {
  content: string;
  task: IComment["task"];
  board: IComment["board"];
  author: IComment["author"];
}

export const createCommentRepo = async (data: CreateCommentRepoInput): Promise<IComment> => {
  const comment = new Comment(data);
  return await comment.save();
};

export const findCommentsByTaskRepo = async (taskId: string): Promise<IComment[]> => {
  return await Comment.find({ task: taskId })
    .populate("author", "name email")
    .sort({ createdAt: 1 });
};

export const findCommentByIdRepo = async (commentId: string): Promise<IComment | null> => {
  return await Comment.findById(commentId);
};

export const findCommentByIdPopulatedRepo = async (commentId: string): Promise<IComment | null> => {
  return await Comment.findById(commentId).populate("author", "name email");
};

export const updateCommentByIdRepo = async (
  commentId: string,
  content: string
): Promise<IComment | null> => {
  return await Comment.findByIdAndUpdate(
    commentId,
    { content },
    { new: true, runValidators: true }
  ).populate("author", "name email");
};

export const deleteCommentByIdRepo = async (commentId: string): Promise<IComment | null> => {
  return await Comment.findByIdAndDelete(commentId);
};

export const deleteCommentsByTaskRepo = async (taskIds: string | string[]): Promise<void> => {
  const ids = Array.isArray(taskIds) ? taskIds : [taskIds];
  if (ids.length === 0) return;
  await Comment.deleteMany({ task: { $in: ids } });
};

export const deleteCommentsByBoardRepo = async (boardId: string): Promise<void> => {
  await Comment.deleteMany({ board: boardId });
};

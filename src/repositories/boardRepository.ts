import Board, { IBoard } from "../models/Board";

export const createBoardRepo = async (boardData: Partial<IBoard>) => {
  const board = new Board(boardData);
  return await board.save();
};

export const findBoardsByWorkspaceRepo = async (workspaceId: string) => {
  return await Board.find({ workspace: workspaceId })
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });
};

export const findBoardByIdRepo = async (boardId: string) => {
  return await Board.findById(boardId);
};

export const updateBoardByIdRepo = async (boardId: string, updateData: Partial<IBoard>) => {
  return await Board.findByIdAndUpdate(boardId, updateData, {
    new: true,
    runValidators: true,
  });
};

export const deleteBoardByIdRepo = async (boardId: string) => {
  return await Board.findByIdAndDelete(boardId);
};

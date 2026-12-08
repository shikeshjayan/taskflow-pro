import mongoose from "mongoose";
import Board, { IBoard } from "../models/Board";

export interface CreateBoardRepoInput {
  title: string;
  description?: string;
  workspace: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  background?: string;
}

export interface UpdateBoardRepoInput {
  title?: string;
  description?: string;
  background?: string;
}

export const createBoardRepo = async (
  boardData: CreateBoardRepoInput
): Promise<IBoard> => {
  const board = new Board(boardData);
  return await board.save();
};

export const findBoardsByWorkspaceRepo = async (
  workspaceId: string
): Promise<IBoard[]> => {
  return await Board.find({ workspace: workspaceId })
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });
};

export const findBoardByIdRepo = async (
  boardId: string
): Promise<IBoard | null> => {
  return await Board.findById(boardId);
};

export const updateBoardByIdRepo = async (
  boardId: string,
  updateData: UpdateBoardRepoInput
): Promise<IBoard | null> => {
  return await Board.findByIdAndUpdate(boardId, updateData, {
    new: true,
    runValidators: true,
  });
};

export const deleteBoardByIdRepo = async (
  boardId: string
): Promise<IBoard | null> => {
  return await Board.findByIdAndDelete(boardId);
};

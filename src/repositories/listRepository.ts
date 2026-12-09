import { DeleteResult } from "mongoose";
import List, { IList } from "../models/List";

export interface ListPositionUpdate {
  listId: string;
  position: number;
}

export const createListRepo = async (data: Partial<IList>) => {
  const list = new List(data);
  return await list.save();
};

export const countListsByBoardRepo = async (boardId: string) => {
  return await List.countDocuments({ board: boardId });
};

export const findListsByBoardRepo = async (boardId: string) => {
  return await List.find({ board: boardId }).sort({ position: 1, createdAt: 1 });
};

export const findListByIdRepo = async (listId: string) => {
  return await List.findById(listId);
};

export const updateListByIdRepo = async (listId: string, updateData: Partial<IList>) => {
  return await List.findByIdAndUpdate(listId, updateData, {
    new: true,
    runValidators: true,
  });
};

export const deleteListByIdRepo = async (listId: string) => {
  return await List.findByIdAndDelete(listId);
};

export const deleteListsByBoardRepo = async (boardId: string): Promise<DeleteResult> => {
  return await List.deleteMany({ board: boardId });
};

export const bulkUpdateListPositionsRepo = async (updates: ListPositionUpdate[]) => {
  if (updates.length === 0) return;

  await List.bulkWrite(
    updates.map((update) => ({
      updateOne: {
        filter: { _id: update.listId },
        update: { $set: { position: update.position } },
      },
    }))
  );
};

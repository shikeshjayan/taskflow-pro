import { DeleteResult, UpdateQuery } from "mongoose";
import Task, { ITask } from "../models/Task";

export interface TaskPositionUpdate {
  taskId: string;
  listId?: string;
  position: number;
}

export type TaskUpdateInput = Partial<
  Pick<ITask, "title" | "description" | "priority" | "labels" | "assignees">
> & {
  dueDate?: Date | null;
};

export const createTaskRepo = async (data: Partial<ITask>) => {
  const task = new Task(data);
  return await task.save();
};

export const countTasksByListRepo = async (listId: string) => {
  return await Task.countDocuments({ list: listId });
};

export const findTasksByBoardRepo = async (boardId: string) => {
  return await Task.find({ board: boardId })
    .populate("assignees", "name email")
    .populate("createdBy", "name email")
    .sort({ position: 1, createdAt: 1 });
};

export const findTasksByListRepo = async (listId: string) => {
  return await Task.find({ list: listId }).sort({ position: 1 });
};

export const findTaskByIdRepo = async (taskId: string) => {
  return await Task.findById(taskId)
    .populate("assignees", "name email")
    .populate("createdBy", "name email");
};

export const updateTaskByIdRepo = async (taskId: string, updateData: TaskUpdateInput) => {
  return await Task.findByIdAndUpdate(taskId, updateData as unknown as UpdateQuery<ITask>, {
    new: true,
    runValidators: true,
  })
    .populate("assignees", "name email")
    .populate("createdBy", "name email");
};

export const deleteTaskByIdRepo = async (taskId: string) => {
  return await Task.findByIdAndDelete(taskId);
};

export const deleteTasksByListRepo = async (listId: string): Promise<DeleteResult> => {
  return await Task.deleteMany({ list: listId });
};

export const deleteTasksByBoardRepo = async (boardId: string): Promise<DeleteResult> => {
  return await Task.deleteMany({ board: boardId });
};

export const bulkUpdateTaskPositionsRepo = async (updates: TaskPositionUpdate[]) => {
  if (updates.length === 0) return;

  await Task.bulkWrite(
    updates.map((update) => ({
      updateOne: {
        filter: { _id: update.taskId },
        update: {
          $set: {
            position: update.position,
            ...(update.listId ? { list: update.listId } : {}),
          },
        },
      },
    }))
  );
};

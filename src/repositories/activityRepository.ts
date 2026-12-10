import { DeleteResult } from "mongoose";
import Activity, { IActivity } from "../models/Activity";

export interface CreateActivityRepoInput {
  task: IActivity["task"];
  board: IActivity["board"];
  actor: IActivity["actor"];
  action: string;
  details: string;
}

const toEmptyDeleteResult = (): DeleteResult => ({ acknowledged: true, deletedCount: 0 });

export const createActivityRepo = async (data: CreateActivityRepoInput) => {
  const activity = new Activity(data);
  return await activity.save();
};

export const findActivitiesByTaskRepo = async (taskId: string) => {
  return await Activity.find({ task: taskId })
    .populate("actor", "name email")
    .sort({ createdAt: -1 });
};

export const deleteActivitiesByTaskRepo = async (
  taskId: string | string[]
): Promise<DeleteResult> => {
  const taskIds = Array.isArray(taskId) ? taskId : [taskId];
  if (taskIds.length === 0) {
    return toEmptyDeleteResult();
  }

  return await Activity.deleteMany({ task: { $in: taskIds } });
};

export const deleteActivitiesByBoardRepo = async (boardId: string): Promise<DeleteResult> => {
  return await Activity.deleteMany({ board: boardId });
};

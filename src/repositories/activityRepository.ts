import Activity, { IActivity } from "../models/Activity";

export interface CreateActivityRepoInput {
  task: IActivity["task"];
  board: IActivity["board"];
  actor: IActivity["actor"];
  action: IActivity["action"];
  details: string;
}

export const createActivityRepo = async (data: CreateActivityRepoInput): Promise<IActivity> => {
  const activity = new Activity(data);
  return await activity.save();
};

export const findActivitiesByTaskRepo = async (taskId: string): Promise<IActivity[]> => {
  return await Activity.find({ task: taskId })
    .populate("actor", "name email")
    .sort({ createdAt: -1 });
};

export const deleteActivitiesByTaskRepo = async (taskIds: string | string[]): Promise<void> => {
  const ids = Array.isArray(taskIds) ? taskIds : [taskIds];
  if (ids.length === 0) return;
  await Activity.deleteMany({ task: { $in: ids } });
};

export const deleteActivitiesByBoardRepo = async (boardId: string): Promise<void> => {
  await Activity.deleteMany({ board: boardId });
};

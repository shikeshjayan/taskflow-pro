import mongoose from "mongoose";
import { IActivity } from "../models/Activity";
import { createActivityRepo, findActivitiesByTaskRepo } from "../repositories/activityRepository";
import { findTaskByIdRepo } from "../repositories/taskRepository";
import { assertBoardAccess } from "./accessService";
import { AppError } from "../utills/AppError";

interface LogActivityInput {
  taskId: string;
  boardId: string;
  actorId: string;
  action: IActivity["action"];
  details: string;
}

export const logActivityService = async ({
  taskId,
  boardId,
  actorId,
  action,
  details,
}: LogActivityInput): Promise<IActivity> => {
  return await createActivityRepo({
    task: new mongoose.Types.ObjectId(taskId),
    board: new mongoose.Types.ObjectId(boardId),
    actor: new mongoose.Types.ObjectId(actorId),
    action,
    details,
  });
};

export const getTaskActivitiesService = async (
  taskId: string,
  userId: string
): Promise<IActivity[]> => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  await assertBoardAccess(String(task.board), userId);
  return await findActivitiesByTaskRepo(taskId);
};

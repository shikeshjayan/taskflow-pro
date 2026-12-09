import mongoose from "mongoose";
import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findListByIdRepo } from "../repositories/listRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import {
  bulkUpdateTaskPositionsRepo,
  countTasksByListRepo,
  createTaskRepo,
  deleteTaskByIdRepo,
  findTaskByIdRepo,
  findTasksByBoardRepo,
  findTasksByListRepo,
  TaskPositionUpdate,
  TaskUpdateInput,
  updateTaskByIdRepo,
} from "../repositories/taskRepository";
import { AppError } from "../utills/AppError";
import { IWorkspace } from "../models/Workspace";
<<<<<<< Updated upstream
import { TaskPriority } from "../models/Task";
=======
import { TaskPriority, ITask } from "../models/Task";
import { emitBoardEvent } from "../config/socket";
import { boardTasksCacheKey, getCache, invalidateBoardCache, setCache } from "../config/redis";
>>>>>>> Stashed changes

interface CreateTaskInput {
  title: string;
  description?: string;
  listId: string;
  priority?: TaskPriority;
  dueDate?: string;
  labels?: string[];
  assignees?: string[];
}

interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  labels?: string[];
  assignees?: string[];
}

interface MoveTaskInput {
  targetListId: string;
  newPosition: number;
}

const getMemberId = (user: unknown): string => {
  if (!user) return "";
  if (typeof user === "object" && user !== null && "_id" in (user as Record<string, unknown>)) {
    return String((user as { _id: unknown })._id);
  }
  return String(user);
};

const isMemberOfWorkspace = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member) => getMemberId(member.user as unknown) === userId);
};

const getWorkspaceOrThrow = async (workspaceId: string) => {
  const workspace = await findWorkspaceByIdRepo(workspaceId);
  if (!workspace) {
    throw new AppError("Workspace not found", 404);
  }
  return workspace;
};

const assertWorkspaceMembership = (workspace: IWorkspace, userId: string) => {
  if (!isMemberOfWorkspace(workspace, userId)) {
    throw new AppError("You are not a member of this workspace", 403);
  }
};

const assertBoardAccess = async (boardId: string, userId: string) => {
  const board = await findBoardByIdRepo(boardId);
  if (!board) {
    throw new AppError("Board not found", 404);
  }

  const workspace = await getWorkspaceOrThrow(String(board.workspace));
  assertWorkspaceMembership(workspace, userId);

  return { board, workspace };
};

const assertAssigneesValid = (workspace: IWorkspace, assignees?: string[]) => {
  if (!assignees || assignees.length === 0) return;

  const memberIds = new Set(workspace.members.map((member) => getMemberId(member.user as unknown)));
  const hasInvalidAssignee = assignees.some((assigneeId) => !memberIds.has(assigneeId));
  if (hasInvalidAssignee) {
    throw new AppError("One or more assignees are not members of this workspace", 400);
  }
};

export const createTaskService = async (
  { title, description, listId, priority, dueDate, labels, assignees }: CreateTaskInput,
  userId: string
) => {
  const list = await findListByIdRepo(listId);
  if (!list) {
    throw new AppError("List not found", 404);
  }

  const boardId = String(list.board);
  const { workspace } = await assertBoardAccess(boardId, userId);
  assertAssigneesValid(workspace, assignees);

  const position = await countTasksByListRepo(listId);
  const task = await createTaskRepo({
    title,
    description,
    list: new mongoose.Types.ObjectId(listId),
    board: new mongoose.Types.ObjectId(boardId),
    position,
    priority,
    dueDate: dueDate ? new Date(dueDate) : undefined,
    labels,
    assignees: assignees?.map((assigneeId) => new mongoose.Types.ObjectId(assigneeId)),
    createdBy: new mongoose.Types.ObjectId(userId),
  });

  const populatedTask = await findTaskByIdRepo(String(task._id));
  if (!populatedTask) {
    throw new AppError("Task not found", 404);
  }

<<<<<<< Updated upstream
=======
  await logActivityService({
    taskId: String(populatedTask._id),
    boardId,
    actorId: userId,
    action: "TASK_CREATED",
    details: "created this task",
  }).catch(async (error: unknown) => {
    // Keep the task and its required activity log consistent: if the log write
    // fails, drop the just-created task so a retry cannot duplicate it.
    await deleteTaskByIdRepo(String(populatedTask._id));
    throw error;
  });

  await invalidateBoardCache(boardId);
  emitBoardEvent(boardId, "task:created", { task: populatedTask });
>>>>>>> Stashed changes
  return populatedTask;
};

export const getTasksByBoardService = async (boardId: string, userId: string) => {
  await assertBoardAccess(boardId, userId);

  const cacheKey = boardTasksCacheKey(boardId);
  const cachedTasks = await getCache<Awaited<ReturnType<typeof findTasksByBoardRepo>>>(cacheKey);
  if (cachedTasks) {
    return cachedTasks;
  }

  const tasks = await findTasksByBoardRepo(boardId);
  await setCache(cacheKey, tasks);
  return tasks;
};

export const getTaskByIdService = async (taskId: string, userId: string) => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  await assertBoardAccess(String(task.board), userId);
  return task;
};

export const updateTaskService = async (
  taskId: string,
  userId: string,
  { title, description, priority, dueDate, labels, assignees }: UpdateTaskInput
) => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  const { workspace } = await assertBoardAccess(String(task.board), userId);
  assertAssigneesValid(workspace, assignees);

  const updateData: TaskUpdateInput = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (priority !== undefined) updateData.priority = priority;
  if (labels !== undefined) updateData.labels = labels;
  if (assignees !== undefined) {
    updateData.assignees = assignees.map((assigneeId) => new mongoose.Types.ObjectId(assigneeId));
  }
  if (dueDate !== undefined) {
    updateData.dueDate = dueDate === null ? null : new Date(dueDate);
  }

  const updatedTask = await updateTaskByIdRepo(taskId, updateData);
  if (!updatedTask) {
    throw new AppError("Task not found", 404);
  }

<<<<<<< Updated upstream
=======
  if (changedFields.length > 0) {
    await logActivityService({
      taskId,
      boardId: String(task.board),
      actorId: userId,
      action: "TASK_UPDATED",
      details: `updated ${changedFields.join(", ")}`,
    });
  }

  await invalidateBoardCache(String(updatedTask.board));
  emitBoardEvent(String(updatedTask.board), "task:updated", { task: updatedTask });
>>>>>>> Stashed changes
  return updatedTask;
};

export const moveTaskService = async (
  taskId: string,
  userId: string,
  { targetListId, newPosition }: MoveTaskInput
) => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  const targetList = await findListByIdRepo(targetListId);
  if (!targetList) {
    throw new AppError("List not found", 404);
  }

  if (String(targetList.board) !== String(task.board)) {
    throw new AppError("Tasks cannot be moved across boards", 400);
  }

  await assertBoardAccess(String(task.board), userId);

  const sourceListId = String(task.list);
  const isSameList = sourceListId === targetListId;

  const sourceTasks = await findTasksByListRepo(sourceListId);
  const remainingSourceTasks = sourceTasks.filter((sourceTask) => String(sourceTask._id) !== taskId);

  const targetTasks = isSameList
    ? remainingSourceTasks
    : await findTasksByListRepo(targetListId);

  const clampedPosition = Math.min(Math.max(newPosition, 0), targetTasks.length);
  targetTasks.splice(clampedPosition, 0, task);

  const positionUpdates: TaskPositionUpdate[] = [];

  if (!isSameList) {
    positionUpdates.push(
      ...remainingSourceTasks.map((sourceTask, index) => ({
        taskId: String(sourceTask._id),
        position: index,
      }))
    );
  }

  positionUpdates.push(
    ...targetTasks.map((targetTask, index) => ({
      taskId: String(targetTask._id),
      position: index,
      ...(isSameList ? {} : { listId: targetListId }),
    }))
  );

  await bulkUpdateTaskPositionsRepo(positionUpdates);

<<<<<<< Updated upstream
  return await findTaskByIdRepo(taskId);
=======
  if (!isSameList) {
    await logActivityService({
      taskId,
      boardId: String(task.board),
      actorId: userId,
      action: "TASK_MOVED",
      details: `moved task from "${sourceList?.title ?? "Unknown"}" to "${targetList.title}"`,
    });
  } else if (task.position !== clampedPosition) {
    await logActivityService({
      taskId,
      boardId: String(task.board),
      actorId: userId,
      action: "TASK_REORDERED",
      details: "reordered this task",
    });
  }

  const movedTask = await findTaskByIdRepo(taskId);
  if (!movedTask) {
    throw new AppError("Task not found", 404);
  }

  await invalidateBoardCache(String(movedTask.board));
  emitBoardEvent(String(movedTask.board), "task:moved", {
    task: movedTask,
    sourceListId,
    targetListId,
    newPosition: clampedPosition,
  });

  return movedTask;
>>>>>>> Stashed changes
};

export const deleteTaskService = async (taskId: string, userId: string) => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  const listId = String(task.list);
  await assertBoardAccess(String(task.board), userId);

  const deletedTask = await deleteTaskByIdRepo(taskId);
  if (!deletedTask) {
    throw new AppError("Task not found", 404);
  }

  const remainingTasks = await findTasksByListRepo(listId);
  await bulkUpdateTaskPositionsRepo(
    remainingTasks.map((remainingTask, index) => ({
      taskId: String(remainingTask._id),
      position: index,
    }))
  );

<<<<<<< Updated upstream
=======
  await invalidateBoardCache(boardId);
  emitBoardEvent(boardId, "task:deleted", { boardId, listId, taskId });
>>>>>>> Stashed changes
  return deletedTask;
};

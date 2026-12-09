import mongoose from "mongoose";
import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findListByIdRepo } from "../repositories/listRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { deleteCommentsByTaskRepo } from "../repositories/commentRepository";
import { deleteActivitiesByTaskRepo } from "../repositories/activityRepository";
import { logActivityService } from "./activityService";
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
import { TaskPriority, ITask } from "../models/Task";
import { emitBoardEvent } from "../config/socket";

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

const sameStringSet = (first: string[], second: string[]): boolean => {
  if (first.length !== second.length) return false;
  const sortedFirst = [...first].sort();
  const sortedSecond = [...second].sort();
  return sortedFirst.every((value, index) => value === sortedSecond[index]);
};

const getChangedFields = (task: ITask, input: UpdateTaskInput): string[] => {
  const changedFields: string[] = [];

  if (input.title !== undefined && input.title !== task.title) {
    changedFields.push("title");
  }
  if (input.description !== undefined && input.description !== (task.description ?? "")) {
    changedFields.push("description");
  }
  if (input.priority !== undefined && input.priority !== task.priority) {
    changedFields.push("priority");
  }
  if (input.dueDate !== undefined) {
    const currentDueDate = task.dueDate ? new Date(task.dueDate).getTime() : null;
    const nextDueDate = input.dueDate === null ? null : new Date(input.dueDate).getTime();
    if (currentDueDate !== nextDueDate) {
      changedFields.push("dueDate");
    }
  }
  if (input.labels !== undefined && !sameStringSet(input.labels, task.labels ?? [])) {
    changedFields.push("labels");
  }
  if (
    input.assignees !== undefined &&
    !sameStringSet(input.assignees, (task.assignees ?? []).map((assignee) => String(assignee)))
  ) {
    changedFields.push("assignees");
  }

  return changedFields;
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

  emitBoardEvent(boardId, "task:created", { task: populatedTask });
  return populatedTask;
};

export const getTasksByBoardService = async (boardId: string, userId: string) => {
  await assertBoardAccess(boardId, userId);
  return await findTasksByBoardRepo(boardId);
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

  const changedFields = getChangedFields(task, {
    title,
    description,
    priority,
    dueDate,
    labels,
    assignees,
  });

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

  if (changedFields.length > 0) {
    await logActivityService({
      taskId,
      boardId: String(task.board),
      actorId: userId,
      action: "TASK_UPDATED",
      details: `updated ${changedFields.join(", ")}`,
    });
  }

  emitBoardEvent(String(updatedTask.board), "task:updated", { task: updatedTask });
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
  const sourceList = isSameList ? null : await findListByIdRepo(sourceListId);

  const sourceTasks = await findTasksByListRepo(sourceListId);
  const remainingSourceTasks = sourceTasks.filter((sourceTask) => String(sourceTask._id) !== taskId);

  const targetTasks = isSameList ? remainingSourceTasks : await findTasksByListRepo(targetListId);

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

  emitBoardEvent(String(movedTask.board), "task:moved", {
    task: movedTask,
    sourceListId,
    targetListId,
    newPosition: clampedPosition,
  });

  return movedTask;
};

export const deleteTaskService = async (taskId: string, userId: string) => {
  const task = await findTaskByIdRepo(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }

  const boardId = String(task.board);
  const listId = String(task.list);
  await assertBoardAccess(boardId, userId);

  await deleteCommentsByTaskRepo(taskId);
  await deleteActivitiesByTaskRepo(taskId);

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

  emitBoardEvent(boardId, "task:deleted", { boardId, listId, taskId });
  return deletedTask;
};

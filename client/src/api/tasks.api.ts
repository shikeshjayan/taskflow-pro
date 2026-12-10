import axiosInstance from './axiosInstance';
import type { Task, TaskPriority } from '@/types/index';

type CreateTaskBody = {
  title: string;
  description?: string;
  listId: string;
  priority?: TaskPriority;
  dueDate?: string;
  labels?: string[];
  assignees?: string[];
};

type UpdateTaskBody = Partial<
  Omit<Task, '_id' | 'createdAt' | 'updatedAt' | 'list' | 'board'>
>;

type MoveTaskBody = {
  targetListId: string;
  newPosition: number;
};

export const tasksApi = {
  create: (body: CreateTaskBody) =>
    axiosInstance.post<{ data: Task }>('/tasks', body).then((res) => res.data.data),

  list: (boardId: string) =>
    axiosInstance
      .get<{ data: Task[] }>(`/tasks/board/${boardId}`)
      .then((res) => res.data.data),

  get: (id: string) =>
    axiosInstance.get<{ data: Task }>(`/tasks/${id}`).then((res) => res.data.data),

  update: (id: string, body: UpdateTaskBody) =>
    axiosInstance
      .patch<{ data: Task }>(`/tasks/${id}`, body)
      .then((res) => res.data.data),

  move: (taskId: string, body: MoveTaskBody) =>
    axiosInstance
      .patch<{ data: Task }>(`/tasks/${taskId}/move`, body)
      .then((res) => res.data.data),

  remove: (id: string) =>
    axiosInstance
      .delete<{ data: { message: string } }>(`/tasks/${id}`)
      .then((res) => res.data.data),
};

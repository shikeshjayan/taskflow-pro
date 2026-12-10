import axiosInstance from './axiosInstance';
import type { Board } from '@/types/index';

type CreateBoardBody = {
  title: string;
  description?: string;
  workspaceId: string;
  background?: string;
};

type UpdateBoardBody = Partial<Pick<Board, 'title' | 'description' | 'background'>>;

export const boardsApi = {
  create: (body: CreateBoardBody) =>
    axiosInstance.post<{ data: Board }>('/boards', body).then((res) => res.data.data),

  list: (workspaceId: string) =>
    axiosInstance
      .get<{ data: Board[] }>(`/boards/workspace/${workspaceId}`)
      .then((res) => res.data.data),

  get: (id: string) =>
    axiosInstance.get<{ data: Board }>(`/boards/${id}`).then((res) => res.data.data),

  update: (id: string, body: UpdateBoardBody) =>
    axiosInstance
      .patch<{ data: Board }>(`/boards/${id}`, body)
      .then((res) => res.data.data),

  remove: (id: string) =>
    axiosInstance
      .delete<{ data: { message: string } }>(`/boards/${id}`)
      .then((res) => res.data.data),
};

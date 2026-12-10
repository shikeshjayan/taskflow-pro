import axiosInstance from './axiosInstance';
import type { List } from '@/types/index';

type CreateListBody = {
  title: string;
  boardId: string;
};

type UpdateListBody = {
  title: string;
};

export const listsApi = {
  create: (body: CreateListBody) =>
    axiosInstance.post<{ data: List }>('/lists', body).then((res) => res.data.data),

  list: (boardId: string) =>
    axiosInstance
      .get<{ data: List[] }>(`/lists/board/${boardId}`)
      .then((res) => res.data.data),

  reorder: (boardId: string, orderedListIds: string[]) =>
    axiosInstance
      .patch<{ data: List[] }>('/lists/reorder', { boardId, orderedListIds })
      .then((res) => res.data.data),

  update: (id: string, body: UpdateListBody) =>
    axiosInstance
      .patch<{ data: List }>(`/lists/${id}`, body)
      .then((res) => res.data.data),

  remove: (id: string) =>
    axiosInstance
      .delete<{ data: { message: string } }>(`/lists/${id}`)
      .then((res) => res.data.data),
};

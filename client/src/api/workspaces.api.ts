import axiosInstance from './axiosInstance';
import type { Workspace } from '@/types/index';

type CreateWorkspaceBody = {
  title: string;
  description?: string;
};

type InviteBody = {
  email: string;
  role?: 'Admin' | 'Member';
};

export const workspacesApi = {
  list: () =>
    axiosInstance
      .get<{ data: Workspace[] }>('/workspaces')
      .then((res) => res.data.data),

  create: (body: CreateWorkspaceBody) =>
    axiosInstance
      .post<{ data: Workspace }>('/workspaces', body)
      .then((res) => res.data.data),

  invite: (id: string, body: InviteBody) =>
    axiosInstance
      .post<{ data: Workspace }>(`/workspaces/${id}/invite`, body)
      .then((res) => res.data.data),
};

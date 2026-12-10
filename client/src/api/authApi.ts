import axiosInstance from './axiosInstance';
import type { User } from '@/types/index';

type RegisterBody = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type LoginBody = {
  email: string;
  password: string;
};

type AuthData = {
  user: User;
  accessToken: string;
};

type RefreshData = {
  accessToken: string;
};

type MeData = {
  user: User;
};

export const authApi = {
  register: (body: RegisterBody) =>
    axiosInstance.post<{ data: AuthData }>('/auth/register', body).then((res) => res.data.data),

  login: (body: LoginBody) =>
    axiosInstance.post<{ data: AuthData }>('/auth/login', body).then((res) => res.data.data),

  logout: () =>
    axiosInstance.post<{ data: { message: string } }>('/auth/logout').then((res) => res.data.data),

  refresh: () =>
    axiosInstance
      .post<{ data: RefreshData }>('/auth/refresh')
      .then((res) => res.data.data),

  getMe: () =>
    axiosInstance.get<{ data: MeData }>('/auth/me').then((res) => res.data.data),
};

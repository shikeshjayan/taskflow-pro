// Shared TypeScript types matching the backend API contract.
// No `any` — use `unknown` + narrowing when needed.

export type User = {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceMember = {
  user: User | string;
  role: 'Admin' | 'Member';
};

export type Workspace = {
  _id: string;
  title: string;
  description?: string;
  // `POST /workspaces` returns a raw ObjectId; `GET /workspaces` populates
  // the owner with `{ _id, name, email }`.
  owner: string | User;
  members: WorkspaceMember[];
  createdAt: string;
  updatedAt: string;
};

export type Board = {
  _id: string;
  title: string;
  description?: string;
  workspace: string;
  createdBy: string;
  background?: string;
  createdAt: string;
  updatedAt: string;
};

export type List = {
  _id: string;
  title: string;
  board: string;
  position: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type Task = {
  _id: string;
  title: string;
  description?: string;
  list: string;
  board: string;
  position: number;
  priority: TaskPriority;
  dueDate?: string;
  labels: string[];
  assignees: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiResponse<T> = {
  success: true;
  data: T;
  message?: string;
};

export type ApiErrorResponse = {
  success: false;
  message: string;
  errors?: Array<{ path: string; message: string }>;
};

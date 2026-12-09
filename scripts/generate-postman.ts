import fs from "fs";
import path from "path";

type Header = { key: string; value: string; type?: string };
type Body = { mode: "raw"; raw: string; options: { raw: { language: "json" } } };
type RequestItem = {
  name: string;
  request: {
    method: string;
    header?: Header[];
    auth?: { type: string };
    body?: Body;
    url: { raw: string; host: string[]; path: string[] };
    description?: string;
  };
  response: unknown[];
  event?: unknown[];
};

const jsonBody = (value: Record<string, unknown>): Body => ({
  mode: "raw",
  raw: JSON.stringify(value, null, 2),
  options: { raw: { language: "json" } },
});

const tokenTestScript = {
  listen: "test",
  script: {
    type: "text/javascript",
    exec: [
      "const res = pm.response.json();",
      "const token = res?.data?.accessToken || res?.accessToken;",
      "if (token) { pm.collectionVariables.set('accessToken', token); }",
    ],
  },
};

const authItems: RequestItem[] = [
  {
    name: "Register",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      auth: { type: "noauth" },
      body: jsonBody({ name: "Test User", email: "test@example.com", password: "Password123", confirmPassword: "Password123" }),
      url: { raw: "{{baseUrl}}/api/auth/register", host: ["{{baseUrl}}"], path: ["api", "auth", "register"] },
    },
    response: [],
    event: [tokenTestScript],
  },
  {
    name: "Login",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      auth: { type: "noauth" },
      body: jsonBody({ email: "test@example.com", password: "Password123" }),
      url: { raw: "{{baseUrl}}/api/auth/login", host: ["{{baseUrl}}"], path: ["api", "auth", "login"] },
    },
    response: [],
    event: [tokenTestScript],
  },
  {
    name: "Logout",
    request: { method: "POST", header: [], url: { raw: "{{baseUrl}}/api/auth/logout", host: ["{{baseUrl}}"], path: ["api", "auth", "logout"] } },
    response: [],
  },
  {
    name: "Get Me",
    request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/auth/me", host: ["{{baseUrl}}"], path: ["api", "auth", "me"] } },
    response: [],
  },
];

const workspaceItems: RequestItem[] = [
  {
    name: "Create Workspace",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ title: "Product Team", description: "Main workspace" }),
      url: { raw: "{{baseUrl}}/api/workspaces", host: ["{{baseUrl}}"], path: ["api", "workspaces"] },
    },
    response: [],
  },
  { name: "Get My Workspaces", request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/workspaces", host: ["{{baseUrl}}"], path: ["api", "workspaces"] } }, response: [] },
  {
    name: "Invite Member",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ email: "member@example.com", role: "Member" }),
      url: { raw: "{{baseUrl}}/api/workspaces/{{workspaceId}}/invite", host: ["{{baseUrl}}"], path: ["api", "workspaces", "{{workspaceId}}", "invite"] },
    },
    response: [],
  },
];

const boardItems: RequestItem[] = [
  {
    name: "Create Board",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ title: "Sprint Board", description: "Current sprint", workspaceId: "{{workspaceId}}", background: "#0079bf" }),
      url: { raw: "{{baseUrl}}/api/boards", host: ["{{baseUrl}}"], path: ["api", "boards"] },
    },
    response: [],
  },
  { name: "Get Boards By Workspace", request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/boards/workspace/{{workspaceId}}", host: ["{{baseUrl}}"], path: ["api", "boards", "workspace", "{{workspaceId}}"] } }, response: [] },
  { name: "Get Board By Id", request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/boards/{{boardId}}", host: ["{{baseUrl}}"], path: ["api", "boards", "{{boardId}}"] } }, response: [] },
  {
    name: "Update Board",
    request: {
      method: "PATCH",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ title: "Updated Board Title", description: "Updated description", background: "#519839" }),
      url: { raw: "{{baseUrl}}/api/boards/{{boardId}}", host: ["{{baseUrl}}"], path: ["api", "boards", "{{boardId}}"] },
    },
    response: [],
  },
  { name: "Delete Board", request: { method: "DELETE", header: [], url: { raw: "{{baseUrl}}/api/boards/{{boardId}}", host: ["{{baseUrl}}"], path: ["api", "boards", "{{boardId}}"] } }, response: [] },
];

const listItems: RequestItem[] = [
  {
    name: "Create List",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ title: "To Do", boardId: "{{boardId}}" }),
      url: { raw: "{{baseUrl}}/api/lists", host: ["{{baseUrl}}"], path: ["api", "lists"] },
    },
    response: [],
  },
  { name: "Get Lists By Board", request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/lists/board/{{boardId}}", host: ["{{baseUrl}}"], path: ["api", "lists", "board", "{{boardId}}"] } }, response: [] },
  {
    name: "Reorder Lists",
    request: {
      method: "PATCH",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ boardId: "{{boardId}}", orderedListIds: ["{{listId}}"] }),
      url: { raw: "{{baseUrl}}/api/lists/reorder", host: ["{{baseUrl}}"], path: ["api", "lists", "reorder"] },
    },
    response: [],
  },
  {
    name: "Update List",
    request: {
      method: "PATCH",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ title: "In Progress" }),
      url: { raw: "{{baseUrl}}/api/lists/{{listId}}", host: ["{{baseUrl}}"], path: ["api", "lists", "{{listId}}"] },
    },
    response: [],
  },
  { name: "Delete List", request: { method: "DELETE", header: [], url: { raw: "{{baseUrl}}/api/lists/{{listId}}", host: ["{{baseUrl}}"], path: ["api", "lists", "{{listId}}"] } }, response: [] },
];

const taskItems: RequestItem[] = [
  {
    name: "Create Task",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({
        title: "Design landing page",
        description: "Create the hero and pricing sections",
        listId: "{{listId}}",
        priority: "High",
        dueDate: "2026-12-15T09:00:00.000Z",
        labels: ["design", "frontend"],
        assignees: [],
      }),
      url: { raw: "{{baseUrl}}/api/tasks", host: ["{{baseUrl}}"], path: ["api", "tasks"] },
    },
    response: [],
  },
  { name: "Get Tasks By Board", request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/tasks/board/{{boardId}}", host: ["{{baseUrl}}"], path: ["api", "tasks", "board", "{{boardId}}"] } }, response: [] },
  { name: "Get Task By Id", request: { method: "GET", header: [], url: { raw: "{{baseUrl}}/api/tasks/{{taskId}}", host: ["{{baseUrl}}"], path: ["api", "tasks", "{{taskId}}"] } }, response: [] },
  {
    name: "Update Task",
    request: {
      method: "PATCH",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({
        title: "Updated task title",
        description: "Revised scope",
        priority: "Urgent",
        dueDate: null,
        labels: ["backend"],
        assignees: [],
      }),
      url: { raw: "{{baseUrl}}/api/tasks/{{taskId}}", host: ["{{baseUrl}}"], path: ["api", "tasks", "{{taskId}}"] },
    },
    response: [],
  },
  {
    name: "Move Task",
    request: {
      method: "PATCH",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ targetListId: "{{listId}}", newPosition: 0 }),
      url: { raw: "{{baseUrl}}/api/tasks/{{taskId}}/move", host: ["{{baseUrl}}"], path: ["api", "tasks", "{{taskId}}", "move"] },
    },
    response: [],
  },
  { name: "Delete Task", request: { method: "DELETE", header: [], url: { raw: "{{baseUrl}}/api/tasks/{{taskId}}", host: ["{{baseUrl}}"], path: ["api", "tasks", "{{taskId}}"] } }, response: [] },
];

const commentItems: RequestItem[] = [
  {
    name: "Create Comment",
    request: {
      method: "POST",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ content: "Looks good - shipping this today." }),
      url: {
        raw: "{{baseUrl}}/api/tasks/{{taskId}}/comments",
        host: ["{{baseUrl}}"],
        path: ["api", "tasks", "{{taskId}}", "comments"],
      },
    },
    response: [],
  },
  {
    name: "Get Task Comments",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/api/tasks/{{taskId}}/comments",
        host: ["{{baseUrl}}"],
        path: ["api", "tasks", "{{taskId}}", "comments"],
      },
    },
    response: [],
  },
  {
    name: "Update Comment",
    request: {
      method: "PATCH",
      header: [{ key: "Content-Type", value: "application/json" }],
      body: jsonBody({ content: "Updated comment text." }),
      url: {
        raw: "{{baseUrl}}/api/tasks/comments/{{commentId}}",
        host: ["{{baseUrl}}"],
        path: ["api", "tasks", "comments", "{{commentId}}"],
      },
    },
    response: [],
  },
  {
    name: "Delete Comment",
    request: {
      method: "DELETE",
      header: [],
      url: {
        raw: "{{baseUrl}}/api/tasks/comments/{{commentId}}",
        host: ["{{baseUrl}}"],
        path: ["api", "tasks", "comments", "{{commentId}}"],
      },
    },
    response: [],
  },
  {
    name: "Get Task Activities",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/api/tasks/{{taskId}}/activities",
        host: ["{{baseUrl}}"],
        path: ["api", "tasks", "{{taskId}}", "activities"],
      },
    },
    response: [],
  },
];

const collection = {
  info: {
    name: "TaskFlow Pro API",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    description: "Generated collection for TaskFlow Pro. Run postman:sync after route/schema changes.",
  },
  auth: { type: "bearer", bearer: [{ key: "token", value: "{{accessToken}}", type: "string" }] },
  variable: [
    { key: "baseUrl", value: "http://localhost:5000", type: "string" },
    { key: "accessToken", value: "", type: "string" },
    { key: "workspaceId", value: "", type: "string" },
    { key: "boardId", value: "", type: "string" },
    { key: "listId", value: "", type: "string" },
    { key: "taskId", value: "", type: "string" },
    { key: "commentId", value: "", type: "string" },
  ],
  item: [
    { name: "Auth", item: authItems },
    { name: "Workspaces", item: workspaceItems },
    { name: "Boards", item: boardItems },
    { name: "Lists", item: listItems },
    { name: "Tasks", item: taskItems },
    { name: "Comments", item: commentItems },
  ],
};

const outPath = path.resolve(__dirname, "../../postman/collection.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(collection, null, 2) + "\n", "utf8");
console.log(`Wrote ${outPath}`);

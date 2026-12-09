import dotenv from "dotenv";
dotenv.config();

import express from "express";
import fs from "node:fs";
import path from "node:path";

const authRoutes = require("../src/routes/authRoutes").default;
const workspaceRoutes = require("../src/routes/workspaceRoutes").default;
const boardRoutes = require("../src/routes/boardRoutes").default;
const listRoutes = require("../src/routes/listRoutes").default;
const taskRoutes = require("../src/routes/taskRoutes").default;

// Sample request bodies keyed by "METHOD /full/path".
const sampleBodies: Record<string, unknown> = {
  "POST /api/auth/register": {
    name: "John Doe",
    email: "john@example.com",
    password: "Passw0rd",
    confirmPassword: "Passw0rd",
  },
  "POST /api/auth/login": {
    email: "john@example.com",
    password: "Passw0rd",
  },
  "POST /api/workspaces": {
    title: "My Workspace",
    description: "A sample workspace",
  },
  "POST /api/workspaces/:id/invite": {
    email: "jane@example.com",
    role: "Member",
  },
  "POST /api/boards": {
    title: "My Board",
    description: "Sprint planning board",
    workspaceId: "{{workspaceId}}",
    background: "#0079bf",
  },
  "PATCH /api/boards/:id": {
    title: "Updated Board Title",
    description: "Updated description",
    background: "#0f766e",
  },
  "POST /api/lists": {
    title: "To Do",
    boardId: "{{boardId}}",
  },
  "PATCH /api/lists/reorder": {
    boardId: "{{boardId}}",
    orderedListIds: ["{{listId}}"],
  },
  "PATCH /api/lists/:id": {
    title: "In Progress",
  },
  "POST /api/tasks": {
    title: "Design login page",
    description: "Create responsive login UI",
    listId: "{{listId}}",
    priority: "High",
    dueDate: "2026-12-31T00:00:00.000Z",
    labels: ["frontend", "auth"],
    assignees: [],
  },
  "PATCH /api/tasks/:id": {
    title: "Design login page (updated)",
    description: "Update responsive login UI",
    priority: "Urgent",
    dueDate: null,
    labels: ["frontend"],
    assignees: [],
  },
  "PATCH /api/tasks/:id/move": {
    targetListId: "{{listId}}",
    newPosition: 0,
  },
  "POST /api/tasks/:taskId/comments": {
    content: "Looks good, please also add validation states.",
  },
  "PATCH /api/tasks/comments/:commentId": {
    content: "Updated comment content.",
  },
};

// Routes that do not require a Bearer token.
const publicRoutes = new Set([
  "POST /api/auth/register",
  "POST /api/auth/login",
  "POST /api/auth/logout",
  "POST /api/auth/refresh",
]);

const app = express();
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/lists", listRoutes);
app.use("/api/tasks", taskRoutes);

interface RouteInfo {
  method: string;
  path: string;
}

// Simpler and reliable: manually mount known routers and read their stacks.
function gather(): RouteInfo[] {
  const result: RouteInfo[] = [];
  const normalize = (p: string) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);

  const authStack = (authRoutes as any).stack || [];
  for (const layer of authStack) {
    if (layer.route) {
      for (const m of Object.keys(layer.route.methods)) {
        result.push({ method: m.toUpperCase(), path: normalize(`/api/auth${layer.route.path}`) });
      }
    }
  }

  const wsStack = (workspaceRoutes as any).stack || [];
  for (const layer of wsStack) {
    if (layer.route) {
      for (const m of Object.keys(layer.route.methods)) {
        result.push({ method: m.toUpperCase(), path: normalize(`/api/workspaces${layer.route.path}`) });
      }
    }
  }

  const boardStack = (boardRoutes as any).stack || [];
  for (const layer of boardStack) {
    if (layer.route) {
      for (const m of Object.keys(layer.route.methods)) {
        result.push({ method: m.toUpperCase(), path: normalize(`/api/boards${layer.route.path}`) });
      }
    }
  }

  const listStack = (listRoutes as any).stack || [];
  for (const layer of listStack) {
    if (layer.route) {
      for (const m of Object.keys(layer.route.methods)) {
        result.push({ method: m.toUpperCase(), path: normalize(`/api/lists${layer.route.path}`) });
      }
    }
  }

  const taskStack = (taskRoutes as any).stack || [];
  for (const layer of taskStack) {
    if (layer.route) {
      for (const m of Object.keys(layer.route.methods)) {
        result.push({ method: m.toUpperCase(), path: normalize(`/api/tasks${layer.route.path}`) });
      }
    }
  }

  return result;
}

const routes = gather();

// Group by second path segment (module).
const folders: Record<string, RouteInfo[]> = {};
for (const r of routes) {
  const parts = r.path.split("/").filter(Boolean);
  let module = parts[1] ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1) : "Root";
  if (module === "Auth") module = "Authentication";
  (folders[module] ||= []).push(r);
}

const tokenScript = [
  "const res = pm.response.json();",
  "const token = res?.data?.accessToken || res?.accessToken;",
  "if (token) {",
  '  pm.collectionVariables.set("accessToken", token);',
  '  console.log("accessToken updated automatically");',
  "}",
];

function toPostmanUrl(routePath: string): string {
  let urlPath = routePath.replace(/^\/api/, "");
  urlPath = urlPath.replace(/:workspaceId/g, "{{workspaceId}}");
  urlPath = urlPath.replace(/:boardId/g, "{{boardId}}");
  urlPath = urlPath.replace(/:listId/g, "{{listId}}");
  urlPath = urlPath.replace(/:taskId/g, "{{taskId}}");
  urlPath = urlPath.replace(/:commentId/g, "{{commentId}}");

  if (routePath.startsWith("/api/boards")) {
    urlPath = urlPath.replace(/:id/g, "{{boardId}}");
  } else if (routePath.startsWith("/api/lists")) {
    urlPath = urlPath.replace(/:id/g, "{{listId}}");
  } else if (routePath.startsWith("/api/tasks")) {
    urlPath = urlPath.replace(/:id/g, "{{taskId}}");
  } else {
    urlPath = urlPath.replace(/:id/g, "{{workspaceId}}");
  }
  return `{{baseUrl}}${urlPath}`;
}

function itemFor(r: RouteInfo) {
  const key = `${r.method} ${r.path}`;
  const isPublic = publicRoutes.has(key);
  const hasBody = ["POST", "PUT", "PATCH"].includes(r.method) && sampleBodies[key];
  const req: any = {
    method: r.method,
    url: toPostmanUrl(r.path),
  };
  if (isPublic) req.auth = { type: "noauth" };
  if (hasBody) {
    req.header = [{ key: "Content-Type", value: "application/json" }];
    req.body = { mode: "raw", raw: JSON.stringify(sampleBodies[key], null, 2) };
  }
  const entry: any = { name: `${r.method} ${r.path}`, request: req };
  if (r.path.endsWith("/login") || r.path.endsWith("/register") || r.path.endsWith("/refresh")) {
    entry.event = [
      {
        listen: "test",
        script: { exec: tokenScript, type: "text/javascript" },
      },
    ];
  }
  return entry;
}

const collection = {
  info: {
    name: "TaskFlow API",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  auth: {
    type: "bearer",
    bearer: [{ key: "token", value: "{{accessToken}}", type: "string" }],
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:5000/api" },
    { key: "accessToken", value: "" },
    { key: "workspaceId", value: "" },
    { key: "boardId", value: "" },
    { key: "listId", value: "" },
    { key: "taskId", value: "" },
    { key: "commentId", value: "" },
  ],
  item: Object.entries(folders).map(([name, rs]) => ({
    name,
    item: rs.map(itemFor),
  })),
};

const outDir = path.join(process.cwd(), "postman");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "collection.json"), JSON.stringify(collection, null, 2));
console.log("Generated postman/collection.json");

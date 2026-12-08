import dotenv from "dotenv";
dotenv.config();

import express from "express";
import fs from "node:fs";
import path from "node:path";

const authRoutes = require("../src/routes/authRoutes").default;
const workspaceRoutes = require("../src/routes/workspaceRoutes").default;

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

interface RouteInfo {
  method: string;
  path: string;
}

function collectRoutes(stack: any[], prefix = ""): RouteInfo[] {
  const routes: RouteInfo[] = [];
  for (const layer of stack) {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map((m) => m.toUpperCase());
      for (const method of methods) {
        routes.push({ method, path: prefix + layer.route.path });
      }
    } else if (layer.name === "router" && layer.handle?.stack) {
      const mountPath = (layer.regexp?.toString() ?? "")
        .replace(/^\/\^/, "")
        .replace(/\\\/\?\(\?=\\\/\|\$\)\/i$/, "")
        .replace(/\\\//g, "/")
        .replace(/\(\?:\(\[\^\\\/\]\+\?\)\)/g, ":param");
      collectRoutes(layer.handle.stack, prefix + (mountPath || "")).forEach((r) =>
        routes.push(r)
      );
    }
  }
  return routes;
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

function itemFor(r: RouteInfo) {
  const key = `${r.method} ${r.path}`;
  const isPublic = publicRoutes.has(key);
  const hasBody = ["POST", "PUT", "PATCH"].includes(r.method) && sampleBodies[key];
  const req: any = {
    method: r.method,
    url: `{{baseUrl}}${r.path.replace(/^\/api/, "").replace(/:id/g, "{{workspaceId}}")}`,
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

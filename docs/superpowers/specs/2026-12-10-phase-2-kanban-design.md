# Phase 2 Design Spec: Kanban Board Workflow (Workspaces, Boards, Lists, Tasks)

**Status:** Draft — awaiting user review  
**Date:** 2026-12-10  
**Repo:** `taskflow-pro/client/`  
**Related:** `TASK_SPEC.md` (Phase 1 complete), `AGENTS.md`, `DESIGN.md`, `API_CONTRACT.md`

---

## 1. Goals & Constraints

Build the full Kanban board workflow on the frontend:

- **Workspaces**: list, create, invite members
- **Boards**: list per workspace, create, view, update, delete
- **Lists**: per-board Kanban columns, create, reorder, update, delete
- **Tasks**: cards within lists, create, view detail, update, move across lists, delete
- **Drag & Drop**: `@dnd-kit/core` + `@dnd-kit/sortable` for list reordering and same-list/cross-list task moves, with optimistic UI updates and rollback on API error
- **Real API calls only** — no mock data; skeleton loading states and empty states throughout
- **REST source of truth** — no socket.io (backend not yet implemented)
- **Strict TypeScript**, zero `any`

Approved route structure:
- `/dashboard` → Workspace dashboard (workspace cards + create)
- `/workspace/:workspaceId/board/:boardId` → Kanban board view

---

## 2. Architecture

### Layering (per AGENTS.md folder structure)

```
src/
├── types/index.ts          # Phase 1 — shared TS interfaces (unchanged)
├── api/
│   ├── axiosInstance.ts    # Phase 1 — axios + 401 refresh interceptor
│   ├── authApi.ts          # Phase 1 — auth service
│   ├── workspaces.api.ts   # NEW — workspace service
│   ├── boards.api.ts       # NEW — board service
│   ├── lists.api.ts        # NEW — list service
│   ├── tasks.api.ts        # NEW — task service
├── store/
│   ├── authStore.ts        # Phase 1 — auth zustand store
│   └── boardStore.ts       # NEW — workspace/board/list/task + UI state
├── hooks/
│   └── useAuthBootstrap.ts # NEW — initAuth on app mount wrapper
├── components/
│   ├── ui/
│   │   ├── Button.tsx      # NEW — btn-primary/secondary/ghost variants
│   │   ├── Input.tsx       # NEW — styled input with label + error
│   │   ├── Modal.tsx       # NEW — backdrop + close button + children
│   │   ├── Badge.tsx       # NEW — priority pill + role badge
│   │   ├── Avatar.tsx      # NEW — initials/avatar circle
│   │   ├── Skeleton.tsx    # NEW — loading placeholders
│   │   └── Dropdown.tsx    # NEW — trigger + menu items
│   ├── layout/
│   │   ├── AppShell.tsx    # NEW — sidebar + topbar + main canvas
│   │   ├── Sidebar.tsx     # NEW — workspaces & boards nav, user profile, logout
│   │   ├── Topbar.tsx      # NEW — board title, member avatars, REST-only indicator
│   │   └── ProtectedRoute.tsx # Phase 1 (unchanged)
│   ├── workspace/
│   │   ├── WorkspaceCard.tsx   # NEW — card with title, desc, members, role badge
│   │   └── CreateWorkspace.tsx # NEW — modal/form for creating workspace
│   ├── board/
│   │   ├── BoardHeader.tsx   # NEW — title, member avatars, invite (admin), filters
│   │   ├── KanbanCanvas.tsx  # NEW — horizontal scrollable flex container
│   │   ├── ListColumn.tsx    # NEW — dnd-kit Sortable column w/ header + tasks + add-card
│   │   └── AddList.tsx       # NEW — "+ Add another list" placeholder column
│   └── task/
│       ├── TaskCard.tsx        # NEW — dnd-kit Sortable item, priority pill, assignees, due date
│       └── TaskDetailModal.tsx # NEW — two-column edit modal (title, desc, list, priority, due, labels, assignees, delete)
├── pages/
│   ├── LoginPage.tsx           # Phase 1 (unchanged)
│   ├── RegisterPage.tsx        # Phase 1 (unchanged)
│   ├── DashboardPage.tsx       # REPLACE — workspace dashboard (was placeholder)
│   └── BoardPage.tsx           # NEW — Kanban board page
├── App.tsx                     # Phase 1 + NEW routes
└── main.tsx                    # Phase 1 (unchanged)
```

### API Service Pattern

Each service file exports typed functions that call `axiosInstance`, unwrap the `{ success, data }` envelope, and return the inner `data`. Errors propagate as thrown Axios errors with `response.data.message` and `response.data.errors` for 422 validation.

Example:
```ts
export const workspacesApi = {
  list: () => axiosInstance.get<{ data: Workspace[] }>('/workspaces').then(r => r.data.data),
  create: (body) => axiosInstance.post<{ data: Workspace }>('/workspaces', body).then(r => r.data.data),
  invite: (id, body) => axiosInstance.post<{ data: Workspace }>(`/workspaces/${id}/invite`, body).then(r => r.data.data),
};
```

### Zustand Store: `boardStore.ts`

State:
- `workspaces: Workspace[]` — all workspaces current user belongs to
- `currentWorkspace: Workspace | null`
- `boards: Board[]` — boards for current workspace
- `currentBoard: Board | null`
- `lists: List[]` — lists for current board (ordered by position)
- `tasks: Task[]` — tasks for current board
- `loading: Record<string, boolean>` — per-resource loading flags
- `error: string | null` — last error message
- `selectedTask: Task | null` — for detail modal

Actions:
- `fetchWorkspaces()`, `createWorkspace()`, `inviteMember(workspaceId, email, role)`
- `fetchBoards(workspaceId)`, `createBoard()`, `updateBoard()`, `deleteBoard()`
- `fetchLists(boardId)`, `createList()`, `reorderLists(boardId, orderedListIds)`, `updateList()`, `deleteList()`
- `fetchTasks(boardId)`, `createTask()`, `updateTask()`, `moveTask(taskId, targetListId, newPosition)`, `deleteTask()`
- `setCurrentWorkspace()`, `setCurrentBoard()`, `setSelectedTask()`, `clearError()`
- Optimistic DnD helpers: `optimisticallyReorderLists(...)`, `optimisticallyMoveTask(...)` with rollback snapshots

### DnD Strategy

- **Lists**: `@dnd-kit/sortable` `Sortable` on each `ListColumn`. On drag end, call `PATCH /api/lists/reorder` with `orderedListIds`. Optimistic: reorder local `lists` array immediately; on failure, roll back and show toast.
- **Tasks**: `@dnd-kit/sortable` `Sortable` on each `TaskCard` within a `ListColumn`. Cross-list moves use a shared `DndContext`. On drop to a different list, call `PATCH /api/tasks/:id/move` with `targetListId` and `newPosition`. Optimistic: move task in local state; on failure, roll back.
- Both use a `snapshot` before mutation and `setTimeout(..., 0)` rollback on error.

### Views & Components

**DashboardPage (`/dashboard`)**
- Skeleton grid while loading `workspaces`
- Empty state (icon + "Create your first workspace" CTA) when zero workspaces
- Grid of `WorkspaceCard` (title, description, member avatars/count, role badge) + `+ Create Workspace` card
- Clicking a workspace card sets `currentWorkspace` in store, fetches that workspace's boards, and renders a boards list within the AppShell shell (boards grid replacing the workspace grid). Clicking a board navigates to `/workspace/:workspaceId/board/:boardId`.

**BoardPage (`/workspace/:workspaceId/board/:boardId`)**
- Inside `AppShell`: `Sidebar` (workspace switcher, boards list), `Topbar` (board title, member avatars, REST-only chip), main canvas = `KanbanCanvas`
- `KanbanCanvas`: horizontal scrollable `flex gap-5 overflow-x-auto`, contains `ListColumn`s + `AddList` placeholder at far right
- `ListColumn`: header (title + task count + options menu), scrollable task list (Sortable), footer `+ Add a card` composer
- `TaskCard`: priority pill, title, footer with due-date badge + labels + assignee avatars; click opens `TaskDetailModal`
- `TaskDetailModal`: two-column (max-w-3xl), left = title + description, right = list selector, assignee selector, priority selector, due date picker, labels, delete (confirm)

---

## 3. Data Flow

### App bootstrap
1. `App.tsx` calls `useAuthStore.initAuth()` on mount (Phase 1)
2. On success, `DashboardPage` mounts, calls `boardStore.fetchWorkspaces()`
3. User clicks a workspace → `boardStore.setCurrentWorkspace()` + `fetchBoards(workspaceId)`
4. User clicks a board → navigate to `/workspace/:wsId/board/:bId`, `BoardPage` calls `fetchLists(boardId)` + `fetchTasks(boardId)`

### Optimistic DnD (example: move task across lists)
1. User drags task card from List A to List B
2. `onDragEnd` → capture `snapshot = { lists, tasks }`
3. Optimistically update `boardStore.tasks` (change `list` and `position`) and `boardStore.lists` if reordering
4. Call `tasksApi.moveTask(taskId, targetListId, newPosition)`
5. On success: store server response (normalized positions)
6. On failure: restore `snapshot`, show error toast

---

## 4. Error Handling

- **401**: handled by axios interceptor (Phase 1) — refresh once, redirect to `/login` on failure
- **422 validation**: display `errors[]` as inline form errors keyed by `path`
- **404/403/500**: show `error` banner with `message`, offer retry
- **Network/offline**: show "Unable to connect" with retry button
- **DnD failure**: rollback to snapshot + toast error

---

## 5. Files to Create / Modify

### New files
1. `src/api/workspaces.api.ts`
2. `src/api/boards.api.ts`
3. `src/api/lists.api.ts`
4. `src/api/tasks.api.ts`
5. `src/store/boardStore.ts`
6. `src/hooks/useAuthBootstrap.ts`
7. `src/components/ui/Button.tsx`
8. `src/components/ui/Input.tsx`
9. `src/components/ui/Modal.tsx`
10. `src/components/ui/Badge.tsx`
11. `src/components/ui/Avatar.tsx`
12. `src/components/ui/Skeleton.tsx`
13. `src/components/ui/Dropdown.tsx`
14. `src/components/layout/AppShell.tsx`
15. `src/components/layout/Sidebar.tsx`
16. `src/components/layout/Topbar.tsx`
17. `src/components/workspace/WorkspaceCard.tsx`
18. `src/components/workspace/CreateWorkspace.tsx`
19. `src/components/board/BoardHeader.tsx`
20. `src/components/board/KanbanCanvas.tsx`
21. `src/components/board/ListColumn.tsx`
22. `src/components/board/AddList.tsx`
23. `src/components/task/TaskCard.tsx`
24. `src/components/task/TaskDetailModal.tsx`
25. `src/pages/BoardPage.tsx`

### Modified files
26. `src/pages/DashboardPage.tsx` — replace placeholder with workspace dashboard
27. `src/App.tsx` — add `/workspace/:workspaceId/board/:boardId` route, wrap dashboard in ProtectedRoute

### Dependencies to add
- `@dnd-kit/core` ^6.0.0
- `@dnd-kit/sortable` ^8.0.0
- `@dnd-kit/utilities` ^3.2.0

---

## 6. Self-Review Checklist

- [ ] No `any` types anywhere — all API responses typed via `ApiResponse<T>` / inline generics
- [ ] All endpoints match `API_CONTRACT.md` exactly (paths, methods, body shapes, response shapes)
- [ ] DnD covers both list reordering (`PATCH /api/lists/reorder`) and task moves (`PATCH /api/tasks/:id/move`)
- [ ] Optimistic updates with rollback snapshots on API failure
- [ ] Skeleton loading states for workspaces, boards, lists, tasks
- [ ] Empty states for no workspaces, no boards, no lists, no tasks
- [ ] Route structure matches approved decisions
- [ ] `withCredentials: true` on axios (Phase 1, unchanged)
- [ ] Accessibility: focus rings, aria labels on icon buttons, semantic HTML

---

**Next step:** Please review this design spec. Once approved, I'll invoke `writing-plans` to create the implementation plan, then implement Phase 2 and verify with `npx tsc --noEmit` and `npm run build`.

@40@
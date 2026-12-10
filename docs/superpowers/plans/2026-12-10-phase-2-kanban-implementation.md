# Phase 2 Kanban Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full Kanban board workflow (workspaces, boards, lists, tasks) with `@dnd-kit` drag-and-drop, optimistic UI updates, rollback on API error, real API calls, skeleton/empty states, and strict TypeScript.

**Architecture:** REST API service layer (`src/api/*.api.ts`) unwraps the `{ success, data }` envelope; a single Zustand `boardStore` holds workspace/board/list/task state with optimistic DnD mutations and rollback snapshots; UI primitives + layout + page components consume the store; React Router serves `/dashboard` and `/workspace/:workspaceId/board/:boardId`.

**Tech Stack:** React 19 + Vite + TypeScript (strict, zero `any`), Tailwind CSS, axios, zustand, react-router-dom, lucide-react, `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`.

**Spec:** `docs/superpowers/specs/2026-12-10-phase-2-kanban-design.md`

## Global Constraints

- `strict: true` TypeScript, zero `any` — use `unknown` + narrowing
- `withCredentials: true` on axios (Phase 1, unchanged)
- Bearer access token from `useAuthStore.getState().accessToken`
- All API endpoints match `API_CONTRACT.md` exactly
- `@dnd-kit` for list reordering (`PATCH /api/lists/reorder`) and task moves (`PATCH /api/tasks/:id/move`)
- Optimistic updates with snapshot rollback on API failure
- Real API calls only — no mock data
- Skeleton loading states and empty states for every async view
- Routes: `/dashboard` (workspaces), `/workspace/:workspaceId/board/:boardId` (Kanban)

## Review Focus

| Input / Failure Mode | Expected Behavior | Owning Task |
|---|---|---|
| 401 on protected API call | axios interceptor refreshes once, then clears auth + redirects to `/login` | Task 1 (axiosInstance, Phase 1) |
| 422 validation errors on form submit | Inline errors keyed by `errors[].path` displayed under fields | Tasks 5, 6, 7 (forms) |
| DnD API failure | Roll back to snapshot, show toast/error | Task 2 (boardStore) |
| Empty workspaces list | Empty state icon + "Create your first workspace" CTA | Task 5 (DashboardPage) |
| Empty lists on a board | Empty board state: prompt to create first list | Task 6 (KanbanCanvas) |
| Network error during fetch | "Unable to connect" banner with retry button | Task 2 (boardStore) |
| Cross-list task move | `PATCH /api/tasks/:id/move` with `targetListId` + `newPosition` | Task 2 + Task 6 |

---

### Task 1: Install DnD dependencies + API service layer

**Files:**
- Modify: `package.json` — add `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- Create: `src/api/workspaces.api.ts`
- Create: `src/api/boards.api.ts`
- Create: `src/api/lists.api.ts`
- Create: `src/api/tasks.api.ts`

**Interfaces:**
- Consumes: `axiosInstance` from `src/api/axiosInstance.ts` (Phase 1)
- Produces:
  - `workspacesApi.list() → Promise<Workspace[]>`
  - `workspacesApi.create(body: { title: string; description?: string }) → Promise<Workspace>`
  - `workspacesApi.invite(id: string, body: { email: string; role?: 'Admin' | 'Member' }) → Promise<Workspace>`
  - `boardsApi.create(body: { title: string; description?: string; workspaceId: string; background?: string }) → Promise<Board>`
  - `boardsApi.list(workspaceId: string) → Promise<Board[]>`
  - `boardsApi.get(id: string) → Promise<Board>`
  - `boardsApi.update(id: string, body: Partial<Pick<Board, 'title' | 'description' | 'background'>>) → Promise<Board>`
  - `boardsApi.remove(id: string) → Promise<{ message: string }>`
  - `listsApi.create(body: { title: string; boardId: string }) → Promise<List>`
  - `listsApi.list(boardId: string) → Promise<List[]>`
  - `listsApi.reorder(boardId: string, orderedListIds: string[]) → Promise<List[]>`
  - `listsApi.update(id: string, body: { title: string }) → Promise<List>`
  - `listsApi.remove(id: string) → Promise<{ message: string }>`
  - `tasksApi.create(body: { title: string; description?: string; listId: string; priority?: TaskPriority; dueDate?: string; labels?: string[]; assignees?: string[] }) → Promise<Task>`
  - `tasksApi.list(boardId: string) → Promise<Task[]>`
  - `tasksApi.get(id: string) → Promise<Task>`
  - `tasksApi.update(id: string, body: Partial<Omit<Task, '_id' | 'createdAt' | 'updatedAt'>>) → Promise<Task>`
  - `tasksApi.move(taskId: string, body: { targetListId: string; newPosition: number }) → Promise<Task>`
  - `tasksApi.remove(id: string) → Promise<{ message: string }>`

- [ ] **Step 1: Add DnD dependencies to `package.json`**
  Add `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` to dependencies.

- [ ] **Step 2: Install dependencies**
  Run `npm install` inside `client/`.

- [ ] **Step 3: Create `src/api/workspaces.api.ts`**
  Implement `list`, `create`, `invite` using `axiosInstance`, unwrap `{ success, data }`.

- [ ] **Step 4: Create `src/api/boards.api.ts`**
  Implement `create`, `list`, `get`, `update`, `remove`.

- [ ] **Step 5: Create `src/api/lists.api.ts`**
  Implement `create`, `list`, `reorder`, `update`, `remove`.

- [ ] **Step 6: Create `src/api/tasks.api.ts`**
  Implement `create`, `list`, `get`, `update`, `move`, `remove`.

- [ ] **Step 7: TypeScript check**
  Run `npx tsc --noEmit` inside `client/` — expect PASS (types imported but unused is fine; unused locals will flag, so prefix with underscore or ensure usage in next task).

---

### Task 2: `boardStore.ts` — Zustand store with optimistic DnD

**Files:**
- Create: `src/store/boardStore.ts`

**Interfaces:**
- Consumes: all API service functions from Task 1 (`workspacesApi`, `boardsApi`, `listsApi`, `tasksApi`)
- Produces:
  - State: `workspaces: Workspace[]`, `currentWorkspace: Workspace | null`, `boards: Board[]`, `currentBoard: Board | null`, `lists: List[]`, `tasks: Task[]`, `loading: Record<string, boolean>`, `error: string | null`, `selectedTask: Task | null`
  - Actions: `fetchWorkspaces()`, `createWorkspace()`, `inviteMember()`, `fetchBoards()`, `createBoard()`, `updateBoard()`, `deleteBoard()`, `fetchLists()`, `createList()`, `reorderLists()`, `updateList()`, `deleteList()`, `fetchTasks()`, `createTask()`, `updateTask()`, `moveTask()`, `deleteTask()`, `setCurrentWorkspace()`, `setCurrentBoard()`, `setSelectedTask()`, `clearError()`
  - Optimistic helpers with snapshot rollback: `optimisticallyReorderLists(boardId, orderedListIds)`, `optimisticallyMoveTask(taskId, targetListId, newPosition)`

- [ ] **Step 1: Write store state + auth-aware actions**
  Define `workspaces`, `currentWorkspace`, `boards`, `currentBoard`, `lists`, `tasks`, `loading`, `error`, `selectedTask`; implement `fetchWorkspaces`, `fetchBoards`, `fetchLists`, `fetchTasks` with `loading` flags and error capture.

- [ ] **Step 2: Write mutation actions (create/update/delete)**
  Implement `createWorkspace`, `inviteMember`, `createBoard`, `updateBoard`, `deleteBoard`, `createList`, `updateList`, `deleteList`, `createTask`, `updateTask`, `deleteTask` — all optimistic-free (server-driven).

- [ ] **Step 3: Write optimistic DnD helpers with snapshot rollback**
  Implement `reorderLists` and `moveTask` — capture snapshot before mutation, apply optimistic update to local state, call API, on success normalize server response, on failure restore snapshot + set error.

- [ ] **Step 4: Write UI-state actions**
  Implement `setCurrentWorkspace`, `setCurrentBoard`, `setSelectedTask`, `clearError`.

- [ ] **Step 5: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 3: UI primitives

**Files:**
- Create: `src/components/ui/Button.tsx`
- Create: `src/components/ui/Input.tsx`
- Create: `src/components/ui/Modal.tsx`
- Create: `src/components/ui/Badge.tsx`
- Create: `src/components/ui/Avatar.tsx`
- Create: `src/components/ui/Skeleton.tsx`
- Create: `src/components/ui/Dropdown.tsx`

**Interfaces:**
- Consumes: Tailwind classes, lucide-react icons
- Produces: pure presentational components (no store dependence)

- [ ] **Step 1: `Button.tsx`** — `btn-primary`, `btn-secondary`, `btn-ghost` variants, `disabled`/`loading` states
- [ ] **Step 2: `Input.tsx`** — label + input + error message, `focus:ring-indigo-500`
- [ ] **Step 3: `Modal.tsx`** — backdrop, close button (X + Escape), `children` content area
- [ ] **Step 4: `Badge.tsx`** — priority pill variants (Low/Medium/High/Urgent) + role badge (Admin/Member)
- [ ] **Step 5: `Avatar.tsx`** — initials fallback from name, `src` prop for image URL
- [ ] **Step 6: `Skeleton.tsx`** — animated pulse block for list/task/workspace skeletons
- [ ] **Step 7: `Dropdown.tsx`** — trigger button + menu items, click-outside close
- [ ] **Step 8: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 4: Layout components (AppShell, Sidebar, Topbar)

**Files:**
- Create: `src/components/layout/AppShell.tsx`
- Create: `src/components/layout/Sidebar.tsx`
- Create: `src/components/layout/Topbar.tsx`

**Interfaces:**
- Consumes: `useAuthStore` (logout), `boardStore` (workspaces, boards, currentWorkspace, setCurrentWorkspace)
- Produces:
  - `AppShell({ children })` — sidebar + topbar + main canvas layout
  - `Sidebar()` — workspace list, board list for current workspace, user profile + logout
  - `Topbar({ title, members?, onInvite? })` — board/workspace title, member avatars, REST-only chip

- [ ] **Step 1: `AppShell.tsx`** — collapsible sidebar layout, main content area
- [ ] **Step 2: `Sidebar.tsx`** — workspaces nav, boards under current workspace, logout button
- [ ] **Step 3: `Topbar.tsx`** — title, avatar stack, invite action (admin), "Offline / REST only" indicator
- [ ] **Step 4: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 5: Workspace components + DashboardPage rewrite

**Files:**
- Create: `src/components/workspace/WorkspaceCard.tsx`
- Create: `src/components/workspace/CreateWorkspace.tsx`
- Modify: `src/pages/DashboardPage.tsx` — replace placeholder with workspace dashboard

**Interfaces:**
- Consumes: `boardStore` (workspaces, currentWorkspace, fetchWorkspaces, createWorkspace, setCurrentWorkspace), `AppShell`
- Produces:
  - `WorkspaceCard` — title, description, member avatars/count, role badge, click handler
  - `CreateWorkspace` — modal/form with title + description, submit → `createWorkspace`
  - `DashboardPage` — skeleton grid while loading, empty state, workspace grid + create card

- [ ] **Step 1: `WorkspaceCard.tsx`** — card with title, description, avatar stack, role badge; click calls `setCurrentWorkspace` + `fetchBoards`
- [ ] **Step 2: `CreateWorkspace.tsx`** — modal with title input, description textarea, submit with loading + inline 422 errors
- [ ] **Step 3: Rewrite `DashboardPage.tsx`** — skeleton loading state, empty state, workspace grid, create card; inside `AppShell`
- [ ] **Step 4: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 6: Board components (BoardHeader, KanbanCanvas, ListColumn, AddList)

**Files:**
- Create: `src/components/board/BoardHeader.tsx`
- Create: `src/components/board/KanbanCanvas.tsx`
- Create: `src/components/board/ListColumn.tsx`
- Create: `src/components/board/AddList.tsx`

**Interfaces:**
- Consumes: `boardStore` (lists, tasks, reorderLists, moveTask, createList), `@dnd-kit/core` (`DndContext`, `useSensors`, `pointerSensor`, `useTransition`, `CSSZeroOffset`), `@dnd-kit/sortable` (`SortableContext`, `Sortable`, `useSortable`, `arrayMove`)
- Produces:
  - `BoardHeader({ title, members, onInvite, onUpdate })` — title, member avatars, invite (admin), filters
  - `KanbanCanvas({ boardId })` — horizontal scrollable flex container wrapping `DndContext`, `ListColumn`s, `AddList`
  - `ListColumn({ list, tasks, onReorder, onAddTask })` — `Sortable` column, header with title + task count, `Sortable` tasks, `+ Add a card` composer
  - `AddList()` — `+ Add another list` placeholder column at far right

- [ ] **Step 1: `BoardHeader.tsx`** — title text, member avatar stack, invite button (Admin only), "Offline / REST only" chip
- [ ] **Step 2: `KanbanCanvas.tsx`** — `DndContext` with pointer sensor, `flex gap-5 overflow-x-auto h-[calc(100vh-3.5rem)] p-6`, renders `ListColumn` per list + `AddList`
- [ ] **Step 3: `ListColumn.tsx`** — `SortableContext` for list + nested `SortableContext` for tasks, header (title + task count + options menu), task cards, `+ Add a card` inline composer
- [ ] **Step 4: `AddList.tsx`** — `+ Add another list` placeholder column, click opens inline create
- [ ] **Step 5: Wire DnD to store** — list reorder → `reorderLists` with optimistic + rollback; task move → `moveTask` with optimistic + rollback
- [ ] **Step 6: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 7: Task components (TaskCard, TaskDetailModal)

**Files:**
- Create: `src/components/task/TaskCard.tsx`
- Create: `src/components/task/TaskDetailModal.tsx`

**Interfaces:**
- Consumes: `boardStore` (tasks, updateTask, deleteTask, setSelectedTask), `TaskDetailModal` opened on card click
- Produces:
  - `TaskCard({ task })` — `Sortable` item, priority pill, title, footer (due-date badge, labels, assignee avatars), click → open modal
  - `TaskDetailModal({ task, onClose })` — two-column modal: left (title + description), right (list selector, assignee selector, priority selector, due date picker, labels, delete confirm)

- [ ] **Step 1: `TaskCard.tsx`** — `@dnd-kit/sortable` `Sortable` item, priority pill (top-left), title, footer row with due date + labels + assignee avatars; click handler
- [ ] **Step 2: `TaskDetailModal.tsx`** — `Modal` wrapper, two-column layout (`max-w-3xl`), title + description editable, list/assignee/priority/due/labels selectors, delete with confirmation, loading/saving states
- [ ] **Step 3: Wire modal to store** — open on card click, save updates via `updateTask`, delete via `deleteTask`
- [ ] **Step 4: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 8: BoardPage + routing + bootstrap hook

**Files:**
- Create: `src/pages/BoardPage.tsx`
- Create: `src/hooks/useAuthBootstrap.ts`
- Modify: `src/App.tsx` — add `/workspace/:workspaceId/board/:boardId` route, wrap dashboard/board in `ProtectedRoute`

**Interfaces:**
- Consumes: `boardStore`, `useAuthStore`, `AppShell`, `BoardHeader`, `KanbanCanvas`
- Produces:
  - `BoardPage()` — fetches lists + tasks for boardId param, renders `AppShell` > `BoardHeader` + `KanbanCanvas`
  - `useAuthBootstrap()` — wrapper that calls `initAuth()` on mount
  - `App.tsx` routes: `/login`, `/register`, `/dashboard` (protected), `/workspace/:workspaceId/board/:boardId` (protected), `/` redirect

- [ ] **Step 1: `useAuthBootstrap.ts`** — hook that calls `useAuthStore.getState().initAuth()` on mount, returns `isInitializing`
- [ ] **Step 2: `BoardPage.tsx`** — route params `workspaceId`, `boardId`; calls `fetchLists(boardId)` + `fetchTasks(boardId)`; renders header + canvas inside `AppShell`
- [ ] **Step 3: Update `App.tsx`** — add board route, wrap `/dashboard` and board route in `ProtectedRoute`, use `useAuthBootstrap`
- [ ] **Step 4: TypeScript check**
  Run `npx tsc --noEmit` — expect PASS.

---

### Task 9: Final verification

**Files:** None (verification only)

**Interfaces:** None

- [ ] **Step 1: Run TypeScript check**
  Run: `npx tsc --noEmit` inside `client/`
  Expected: zero errors, exit code 0

- [ ] **Step 2: Run production build**
  Run: `npm run build` inside `client/`
  Expected: `dist/` built successfully, exit code 0

- [ ] **Step 3: Commit**
  ```bash
  git add -A
  git commit -m "feat: Phase 2 Kanban board workflow (workspaces, boards, lists, tasks, DnD)"
  ```

---

## Self-Review

**1. Spec coverage:** Every section of the design spec maps to tasks:
- API services → Task 1 ✅
- boardStore with optimistic DnD → Task 2 ✅
- UI primitives → Task 3 ✅
- Layout (AppShell, Sidebar, Topbar) → Task 4 ✅
- Workspace components + DashboardPage → Task 5 ✅
- Board components (BoardHeader, KanbanCanvas, ListColumn, AddList) → Task 6 ✅
- Task components (TaskCard, TaskDetailModal) → Task 7 ✅
- BoardPage + routing → Task 8 ✅
- Verification (tsc + build) → Task 9 ✅

**2. Step scan:** Each step produces exactly one checkable result (file creation/modification or command execution). No step carries more than one action. No "TBD" or vague instructions remain.

**3. Type consistency:** All API service function names and signatures defined in Task 1's Interfaces block are consumed by Task 2's boardStore. Store action names match between Task 2 and Tasks 5-8. Component props flow: Task 5's DashboardPage uses `setCurrentWorkspace` from Task 2; Task 6's KanbanCanvas uses `reorderLists`/`moveTask` from Task 2; Task 7's components use `updateTask`/`deleteTask` from Task 2.

**4. Review Focus:** All six input/failure modes have owning tasks:
- 401 → Task 1 (axiosInstance, Phase 1)
- 422 → Tasks 5, 6, 7 (forms)
- DnD failure → Task 2 (rollback)
- Empty workspaces → Task 5 (DashboardPage)
- Empty lists → Task 6 (KanbanCanvas)
- Network error → Task 2 (error capture)

**5. Proportion:** Plan is ~200 lines vs spec ~250 lines. Code blocks are minimal (only the git commit command). Each step is unambiguous — no "handle edge cases" or "add appropriate validation" lines.

---

**Plan complete and saved to `docs/superpowers/plans/2026-12-10-phase-2-kanban-implementation.md`.**

Please review the plan. Does it capture what you want, and which execution approach should we use?

- **Subagent-driven** — A fresh subagent implements each task with a fresh reviewer before the next starts, then a whole-branch review. Most thorough; fresh context per task.
- **Native** — I implement every task myself in this session, then one final review. Cheapest and fastest; the plan carries the design.

For this plan I recommend **Native**, because the tasks are tightly coupled through shared interfaces (boardStore ↔ API services ↔ components) and keeping them in one session prevents interface drift. Which approach do you prefer?

@46@
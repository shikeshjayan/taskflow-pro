import { create } from 'zustand';
import type { Board, List, Task, TaskPriority, Workspace } from '@/types/index';
import {
  workspacesApi,
  boardsApi,
  listsApi,
  tasksApi,
} from '@/api/index';

type BoardState = {
  // Workspaces
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  // Boards
  boards: Board[];
  currentBoard: Board | null;
  // Lists & Tasks
  lists: List[];
  tasks: Task[];
  // UI state
  loading: Record<string, boolean>;
  error: string | null;
  selectedTask: Task | null;
  // Filters (client-side, non-destructive)
  filters: {
    searchQuery: string;
    priorityFilter: TaskPriority | 'ALL';
    assigneeFilter: string | 'ALL';
  };
};

type BoardActions = {
  // Workspaces
  fetchWorkspaces: () => Promise<void>;
  createWorkspace: (body: { title: string; description?: string }) => Promise<void>;
  inviteMember: (
    workspaceId: string,
    body: { email: string; role?: 'Admin' | 'Member' }
  ) => Promise<void>;
  setCurrentWorkspace: (workspace: Workspace | null) => void;

  // Boards
  fetchBoards: (workspaceId: string) => Promise<void>;
  createBoard: (body: {
    title: string;
    description?: string;
    workspaceId: string;
    background?: string;
  }) => Promise<Board>;
  updateBoard: (id: string, body: { title?: string; description?: string; background?: string }) => Promise<void>;
  deleteBoard: (id: string) => Promise<void>;
  setCurrentBoard: (board: Board | null) => void;

  // Lists
  fetchLists: (boardId: string) => Promise<void>;
  createList: (body: { title: string; boardId: string }) => Promise<void>;
  reorderLists: (boardId: string, orderedListIds: string[]) => Promise<void>;
  updateList: (id: string, body: { title: string }) => Promise<void>;
  deleteList: (id: string) => Promise<void>;

  // Tasks
  fetchTasks: (boardId: string) => Promise<void>;
  createTask: (body: {
    title: string;
    description?: string;
    listId: string;
    priority?: TaskPriority;
    dueDate?: string;
    labels?: string[];
    assignees?: string[];
  }) => Promise<void>;
  updateTask: (id: string, body: Partial<Omit<Task, '_id' | 'createdAt' | 'updatedAt' | 'list' | 'board'>>) => Promise<void>;
  moveTask: (taskId: string, body: { targetListId: string; newPosition: number }) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // UI
  setSelectedTask: (task: Task | null) => void;
  clearError: () => void;
  // Filters
  setSearchQuery: (query: string) => void;
  setPriorityFilter: (priority: TaskPriority | 'ALL') => void;
  setAssigneeFilter: (assigneeId: string | 'ALL') => void;
  clearFilters: () => void;
};

type Snapshot = {
  lists: List[];
  tasks: Task[];
};

export const useBoardStore = create<BoardState & BoardActions>((set, get) => ({
  // Initial state
  workspaces: [],
  currentWorkspace: null,
  boards: [],
  currentBoard: null,
  lists: [],
  tasks: [],
  loading: {},
  error: null,
  selectedTask: null,
  filters: {
    searchQuery: '',
    priorityFilter: 'ALL',
    assigneeFilter: 'ALL',
  },

  // ---------- Workspaces ----------

  fetchWorkspaces: async () => {
    set((state) => ({ loading: { ...state.loading, workspaces: true }, error: null }));
    try {
      const workspaces = await workspacesApi.list();
      set({ workspaces, loading: { ...get().loading, workspaces: false } });
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, workspaces: false },
      });
    }
  },

  createWorkspace: async (body) => {
    set((state) => ({ loading: { ...state.loading, createWorkspace: true }, error: null }));
    try {
      const workspace = await workspacesApi.create(body);
      set((state) => ({
        workspaces: [...state.workspaces, workspace],
        loading: { ...get().loading, createWorkspace: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, createWorkspace: false },
      });
      throw err;
    }
  },

  inviteMember: async (workspaceId, body) => {
    set((state) => ({ loading: { ...state.loading, invite: true }, error: null }));
    try {
      const workspace = await workspacesApi.invite(workspaceId, body);
      set((state) => ({
        workspaces: state.workspaces.map((w) => (w._id === workspace._id ? workspace : w)),
        loading: { ...get().loading, invite: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, invite: false },
      });
      throw err;
    }
  },

  setCurrentWorkspace: (workspace) => {
    set({ currentWorkspace: workspace, boards: [], currentBoard: null, lists: [], tasks: [] });
    if (workspace) {
      get().fetchBoards(workspace._id);
    }
  },

  // ---------- Boards ----------

  fetchBoards: async (workspaceId) => {
    set((state) => ({ loading: { ...state.loading, boards: true }, error: null }));
    try {
      const boards = await boardsApi.list(workspaceId);
      set({ boards, loading: { ...get().loading, boards: false } });
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, boards: false },
      });
    }
  },

  createBoard: async (body) => {
    set((state) => ({ loading: { ...state.loading, createBoard: true }, error: null }));
    try {
      const board = await boardsApi.create(body);
      set((state) => ({
        boards: [...state.boards, board],
        loading: { ...get().loading, createBoard: false },
      }));
      return board;
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, createBoard: false },
      });
      throw err;
    }
  },

  updateBoard: async (id, body) => {
    set((state) => ({ loading: { ...state.loading, updateBoard: true }, error: null }));
    try {
      const board = await boardsApi.update(id, body);
      set((state) => ({
        boards: state.boards.map((b) => (b._id === id ? board : b)),
        currentBoard: get().currentBoard?._id === id ? board : get().currentBoard,
        loading: { ...get().loading, updateBoard: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, updateBoard: false },
      });
      throw err;
    }
  },

  deleteBoard: async (id) => {
    set((state) => ({ loading: { ...state.loading, deleteBoard: true }, error: null }));
    try {
      await boardsApi.remove(id);
      set((state) => ({
        boards: state.boards.filter((b) => b._id !== id),
        currentBoard: get().currentBoard?._id === id ? null : get().currentBoard,
        loading: { ...get().loading, deleteBoard: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, deleteBoard: false },
      });
      throw err;
    }
  },

  setCurrentBoard: (board) => {
    set({ currentBoard: board, lists: [], tasks: [] });
    if (board) {
      get().fetchLists(board._id);
      get().fetchTasks(board._id);
    }
  },

  // ---------- Lists ----------

  fetchLists: async (boardId) => {
    set((state) => ({ loading: { ...state.loading, lists: true }, error: null }));
    try {
      const lists = await listsApi.list(boardId);
      set({ lists, loading: { ...get().loading, lists: false } });
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, lists: false },
      });
    }
  },

  createList: async (body) => {
    set((state) => ({ loading: { ...state.loading, createList: true }, error: null }));
    try {
      const list = await listsApi.create(body);
      set((state) => ({
        lists: [...state.lists, list].sort((a, b) => a.position - b.position),
        loading: { ...get().loading, createList: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, createList: false },
      });
      throw err;
    }
  },

  reorderLists: async (boardId, orderedListIds) => {
    const snapshot: Snapshot = { lists: get().lists, tasks: get().tasks };

    // Optimistic update: reorder local lists
    const orderedLists = get().lists
      .filter((list) => orderedListIds.includes(list._id))
      .sort((a, b) => orderedListIds.indexOf(a._id) - orderedListIds.indexOf(b._id));
    const reordered = orderedLists.map((list, index) => ({ ...list, position: index }));
    set({ lists: reordered });

    try {
      const result = await listsApi.reorder(boardId, orderedListIds);
      // Normalize with server response
      set({ lists: result.sort((a, b) => a.position - b.position) });
    } catch (err: unknown) {
      // Roll back
      set({ lists: snapshot.lists });
      set({ error: extractErrorMessage(err) });
      throw err;
    }
  },

  updateList: async (id, body) => {
    set((state) => ({ loading: { ...state.loading, updateList: true }, error: null }));
    try {
      const list = await listsApi.update(id, body);
      set((state) => ({
        lists: state.lists.map((l) => (l._id === id ? list : l)),
        loading: { ...get().loading, updateList: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, updateList: false },
      });
      throw err;
    }
  },

  deleteList: async (id) => {
    set((state) => ({ loading: { ...state.loading, deleteList: true }, error: null }));
    try {
      await listsApi.remove(id);
      set((state) => ({
        lists: state.lists.filter((l) => l._id !== id),
        tasks: state.tasks.filter((t) => t.list !== id),
        loading: { ...get().loading, deleteList: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, deleteList: false },
      });
      throw err;
    }
  },

  // ---------- Tasks ----------

  fetchTasks: async (boardId) => {
    set((state) => ({ loading: { ...state.loading, tasks: true }, error: null }));
    try {
      const tasks = await tasksApi.list(boardId);
      set({ tasks, loading: { ...get().loading, tasks: false } });
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, tasks: false },
      });
    }
  },

  createTask: async (body) => {
    set((state) => ({ loading: { ...state.loading, createTask: true }, error: null }));
    try {
      const task = await tasksApi.create(body);
      set((state) => ({
        tasks: [...state.tasks, task],
        loading: { ...get().loading, createTask: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, createTask: false },
      });
      throw err;
    }
  },

  updateTask: async (id, body) => {
    set((state) => ({ loading: { ...state.loading, updateTask: true }, error: null }));
    try {
      const task = await tasksApi.update(id, body);
      set((state) => ({
        tasks: state.tasks.map((t) => (t._id === id ? task : t)),
        selectedTask:
          get().selectedTask?._id === id ? task : get().selectedTask,
        loading: { ...get().loading, updateTask: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, updateTask: false },
      });
      throw err;
    }
  },

  moveTask: async (taskId, body) => {
    const snapshot: Snapshot = { lists: get().lists, tasks: get().tasks };

    // Optimistic update: move task to target list at new position
    const task = get().tasks.find((t) => t._id === taskId);
    if (!task) {
      set({ error: 'Task not found' });
      throw new Error('Task not found');
    }

    set((state) => {
      const updatedTasks = state.tasks
        .filter((t) => t._id !== taskId)
        .map((t, idx) => {
          // Normalize positions within each list after removal
          const sameListTasks = state.tasks.filter((x) => x.list === t.list && x._id !== taskId);
          const pos = sameListTasks.indexOf(t);
          return { ...t, position: pos >= 0 ? pos : idx };
        });

      // Insert at new position in target list
      const targetListTasks = updatedTasks.filter((t) => t.list === body.targetListId);
      targetListTasks.splice(body.newPosition, 0, { ...task, list: body.targetListId, position: body.newPosition });

      // Re-normalize positions in target list
      const finalTasks = updatedTasks.map((t) => {
        if (t.list === body.targetListId) {
          const pos = targetListTasks.indexOf(t);
          return { ...t, position: pos >= 0 ? pos : t.position };
        }
        return t;
      });

      return { tasks: finalTasks };
    });

    try {
      const result = await tasksApi.move(taskId, body);
      // Normalize with server response: replace the moved task
      set((state) => ({
        tasks: state.tasks.map((t) => (t._id === result._id ? result : t)),
      }));
    } catch (err: unknown) {
      // Roll back
      set({ tasks: snapshot.tasks });
      set({ error: extractErrorMessage(err) });
      throw err;
    }
  },

  deleteTask: async (id) => {
    set((state) => ({ loading: { ...state.loading, deleteTask: true }, error: null }));
    try {
      await tasksApi.remove(id);
      set((state) => ({
        tasks: state.tasks.filter((t) => t._id !== id),
        selectedTask: get().selectedTask?._id === id ? null : get().selectedTask,
        loading: { ...get().loading, deleteTask: false },
      }));
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err),
        loading: { ...get().loading, deleteTask: false },
      });
      throw err;
    }
  },

  // ---------- UI ----------

  setSelectedTask: (task) => {
    set({ selectedTask: task });
  },

  clearError: () => {
    set({ error: null });
  },

  // ---------- Filters ----------

  setSearchQuery: (query) => {
    set({ filters: { ...get().filters, searchQuery: query } });
  },

  setPriorityFilter: (priority) => {
    set({ filters: { ...get().filters, priorityFilter: priority } });
  },

  setAssigneeFilter: (assigneeId) => {
    set({ filters: { ...get().filters, assigneeFilter: assigneeId } });
  },

  clearFilters: () => {
    set({ filters: { searchQuery: '', priorityFilter: 'ALL', assigneeFilter: 'ALL' } });
  },
}));

// ---------- Helpers ----------

function extractErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { data?: { message?: string } } }).response;
    if (response?.data?.message) {
      return response.data.message;
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'An unexpected error occurred';
}

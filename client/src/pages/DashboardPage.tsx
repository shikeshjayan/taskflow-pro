import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, LayoutList } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useBoardStore } from '@/store/boardStore';
import { AppShell } from '@/components/layout/AppShell';
import { WorkspaceCard } from '@/components/workspace/WorkspaceCard';
import { CreateWorkspace } from '@/components/workspace/CreateWorkspace';
import { CreateBoardModal } from '@/components/board/CreateBoardModal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

const WORKSPACE_SKELETONS = 6;
const BOARD_SKELETONS = 3;

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    workspaces,
    loading,
    currentWorkspace,
    boards,
    fetchWorkspaces,
    setCurrentBoard,
  } = useBoardStore();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createBoardOpen, setCreateBoardOpen] = useState(false);

  useEffect(() => {
    if (workspaces.length === 0 && !loading.workspaces) {
      fetchWorkspaces();
    }
  }, [workspaces.length, loading.workspaces, fetchWorkspaces]);

  const handleCreateWorkspace = () => {
    setCreateModalOpen(false);
    // Boards view will be shown after setCurrentWorkspace in WorkspaceCard
  };

  const openBoard = (workspaceId: string, boardId: string) => {
    navigate(`/workspace/${workspaceId}/board/${boardId}`);
  };

  return (
    <AppShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workspaces</h1>
          <p className="text-sm text-slate-600">
            Welcome back, {user?.name?.split(' ')[0] ?? 'there'}
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setCreateModalOpen(true)}
          disabled={loading.createWorkspace}
        >
          <Plus className="w-4 h-4 mr-2" /> Create Workspace
        </Button>
      </div>

      {loading.workspaces && workspaces.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: WORKSPACE_SKELETONS }).map((_, index) => (
            <div key={index} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <Skeleton width="55%" height="1.25rem" />
                <Skeleton width="3.5rem" height="1.125rem" className="rounded-full" />
              </div>
              <Skeleton width="90%" height="0.875rem" className="mb-2" />
              <Skeleton width="65%" height="0.875rem" className="mb-4" />
              <Skeleton width="5.5rem" height="0.75rem" className="mb-3" />
              <div className="flex gap-1">
                <Skeleton width="1.5rem" height="1.5rem" className="rounded-full" />
                <Skeleton width="1.5rem" height="1.5rem" className="rounded-full" />
                <Skeleton width="1.5rem" height="1.5rem" className="rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center">
            <LayoutList className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No workspaces yet</h3>
          <p className="text-sm text-slate-500">
            Create your first workspace to get started with boards and tasks.
          </p>
          <Button
            variant="primary"
            onClick={() => setCreateModalOpen(true)}
            disabled={loading.createWorkspace}
          >
            <Plus className="w-4 h-4 mr-2" /> Create Workspace
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {workspaces.map((workspace) => (
            <WorkspaceCard
              key={workspace._id}
              workspace={workspace}
              onClick={() => {
                navigate('/dashboard');
              }}
            />
          ))}
          <div className="card flex flex-col items-center justify-center h-48 cursor-pointer">
            <Button variant="secondary" onClick={() => setCreateModalOpen(true)} disabled={loading.createWorkspace}>
              <Plus className="w-4 h-4 mr-2" /> Create Workspace
            </Button>
          </div>
        </div>
      )}

      {currentWorkspace && (
        <div className="mt-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <LayoutList className="w-4 h-4" /> Boards in {currentWorkspace.title}
            </h2>
            <Button
              variant="secondary"
              onClick={() => setCreateBoardOpen(true)}
              disabled={loading.createBoard}
            >
              <Plus className="w-4 h-4 mr-2" /> Create Board
            </Button>
          </div>

          {!loading.boards && boards.length === 0 && (
            <p className="text-sm text-slate-500 mb-4">
              No boards yet. Create your first board to start organizing tasks.
            </p>
          )}

          {loading.boards ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: BOARD_SKELETONS }).map((_, index) => (
                <div key={index} className="card overflow-hidden">
                  <Skeleton width="100%" height="3rem" className="rounded-none" />
                  <div className="p-4">
                    <Skeleton width="60%" height="1rem" className="mb-2" />
                    <Skeleton width="85%" height="0.75rem" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {boards.map((board) => (
                <button
                  key={board._id}
                  type="button"
                  onClick={() => {
                    setCurrentBoard(board);
                    openBoard(currentWorkspace._id, board._id);
                  }}
                  className="card overflow-hidden text-left hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div
                    className="h-12"
                    style={{ backgroundColor: board.background ?? '#4F46E5' }}
                  />
                  <div className="p-4">
                    <h3 className="font-semibold text-slate-900">{board.title}</h3>
                    {board.description && (
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                        {board.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCreateBoardOpen(true)}
                className="card flex flex-col items-center justify-center gap-2 min-h-[8.5rem] border-2 border-dashed border-slate-300 text-slate-500 hover:text-indigo-600 hover:border-indigo-400 transition-colors cursor-pointer"
              >
                <Plus className="w-6 h-6" />
                <span className="text-sm font-medium">Create Board</span>
              </button>
            </div>
          )}
        </div>
      )}

      <CreateWorkspace
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={handleCreateWorkspace}
      />

      {currentWorkspace && (
        <CreateBoardModal
          workspaceId={currentWorkspace._id}
          isOpen={createBoardOpen}
          onClose={() => setCreateBoardOpen(false)}
        />
      )}
    </AppShell>
  );
};

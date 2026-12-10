import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, LayoutList } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useBoardStore } from '@/store/boardStore';
import { AppShell } from '@/components/layout/AppShell';
import { WorkspaceCard } from '@/components/workspace/WorkspaceCard';
import { CreateWorkspace } from '@/components/workspace/CreateWorkspace';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    workspaces,
    loading,
    currentWorkspace,
    boards,
    fetchWorkspaces,
  } = useBoardStore();
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    if (workspaces.length === 0 && !loading.workspaces) {
      fetchWorkspaces();
    }
  }, [workspaces.length, loading.workspaces, fetchWorkspaces]);

  const handleCreateWorkspace = () => {
    setCreateModalOpen(false);
    // Boards view will be shown after setCurrentWorkspace in WorkspaceCard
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
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <Skeleton width="48" height="48" className="rounded-full" />
          <p className="text-sm text-slate-500">Loading workspaces...</p>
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

      {currentWorkspace && boards.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <LayoutList className="w-4 h-4" /> Boards in {currentWorkspace.title}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {boards.map((board) => (
              <div key={board._id} className="card p-5 cursor-pointer hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-slate-900">{board.title}</h3>
                {board.description && (
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{board.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <CreateWorkspace
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={handleCreateWorkspace}
      />
    </AppShell>
  );
};

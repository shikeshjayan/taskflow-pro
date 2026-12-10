import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Layout, LogOut } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useBoardStore } from '@/store/boardStore';
import { getUserRoleInWorkspace } from '@/utils/workspaceHelpers';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { CreateBoardModal } from '@/components/board/CreateBoardModal';

export const Sidebar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { workspaces, currentWorkspace, boards, setCurrentWorkspace, setCurrentBoard } =
    useBoardStore();
  const [createBoardOpen, setCreateBoardOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      {/* Workspaces */}
      <div className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
          Workspaces
        </h2>
        <div className="space-y-1">
          {workspaces.map((workspace) => {
            const isActive = currentWorkspace?._id === workspace._id;
            const role = getUserRoleInWorkspace(workspace, user?._id);
            return (
              <button
                key={workspace._id}
                type="button"
                onClick={() => setCurrentWorkspace(workspace)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Avatar name={user?.name} size="sm" />
                  <span className="truncate w-full">{workspace.title}</span>
                </div>
                <Badge variant={role}>{role}</Badge>
              </button>
            );
          })}
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="w-full justify-start">
            <Plus className="w-4 h-4 mr-2" /> Add workspace
          </Button>
        </div>
      </div>

      {/* Boards (under current workspace) */}
      {currentWorkspace && (
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Boards
          </h2>
          <div className="space-y-1">
            {boards.map((board) => (
              <button
                key={board._id}
                type="button"
                onClick={() => {
                  setCurrentBoard(board);
                  navigate(`/workspace/${currentWorkspace._id}/board/${board._id}`);
                }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100 transition-colors`}
              >
                <Layout className="w-4 h-4" />
                <span className="truncate w-full">{board.title}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCreateBoardOpen(true)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100 transition-colors w-full"
            >
              <Plus className="w-4 h-4" />
              <span className="truncate w-full">New board</span>
            </button>
          </div>
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-slate-200">
        <div className="flex items-center gap-3 px-3 py-3">
          <Avatar name={user?.name ?? 'User'} size="md" />
          <div>
            <p className="text-sm font-medium text-slate-900 truncate">
              {user?.name ?? 'User'}
            </p>
            <p className="text-xs text-slate-500 truncate">{user?.email ?? ''}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full btn-ghost justify-start"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4 mr-2" /> Logout
        </button>
      </div>

      {currentWorkspace && (
        <CreateBoardModal
          workspaceId={currentWorkspace._id}
          isOpen={createBoardOpen}
          onClose={() => setCreateBoardOpen(false)}
        />
      )}
    </div>
  );
};

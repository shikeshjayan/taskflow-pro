import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { Edit2, Search, X } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { useAuthStore } from '@/store/authStore';
import { Topbar } from '@/components/layout/Topbar';
import { Dropdown } from '@/components/ui/Dropdown';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { InviteMemberModal } from '@/components/workspace/InviteMemberModal';
import type { TaskPriority } from '@/types/index';

interface BoardHeaderProps {
  title: string;
  members?: Array<{ name?: string; email?: string; avatar?: string }>;
}

export const BoardHeader = ({ title, members }: BoardHeaderProps) => {
  const { workspaceId, boardId } = useParams<{ workspaceId: string; boardId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    currentWorkspace,
    currentBoard,
    updateBoard,
    deleteBoard,
    filters,
    setSearchQuery,
    setPriorityFilter,
    setAssigneeFilter,
    clearFilters,
  } = useBoardStore();

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [editTitle, setEditTitle] = useState(currentBoard?.title ?? '');
  const [editDescription, setEditDescription] = useState(currentBoard?.description ?? '');
  const [editBackground, setEditBackground] = useState(currentBoard?.background ?? '#4F46E5');
  const [editError, setEditError] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [savingBoard, setSavingBoard] = useState(false);

  const backgroundSwatches = ['#4F46E5', '#0F766E', '#B45309', '#DB2777', '#2563EB', '#16A34A'];

  const handleInvite = () => {
    if (currentWorkspace) {
      setInviteModalOpen(true);
    }
  };

  const handleEditBoard = () => {
    setEditTitle(currentBoard?.title ?? '');
    setEditDescription(currentBoard?.description ?? '');
    setEditBackground(currentBoard?.background ?? '#4F46E5');
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleSaveBoard = async () => {
    setEditError(null);
    setSavingBoard(true);
    try {
      await updateBoard(boardId ?? '', {
        title: editTitle || undefined,
        description: editDescription || undefined,
        background: editBackground || undefined,
      });
      setEditModalOpen(false);
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : 'Failed to update board.';
      setEditError(typeof message === 'string' ? message : 'Failed to update board.');
    } finally {
      setSavingBoard(false);
    }
  };

  const handleDeleteBoard = async () => {
    if (!window.confirm('Are you sure you want to delete this board? This cannot be undone.')) {
      return;
    }
    try {
      await deleteBoard(boardId ?? '');
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : 'Failed to delete board.';
      setBoardError(typeof message === 'string' ? message : 'Failed to delete board.');
    }
  };

  const isOwner = currentWorkspace?.owner === user?._id;
  const isAdminMember =
    currentWorkspace?.members.some(
      (m) => typeof m.user !== 'string' && m.user._id === user?._id && m.role === 'Admin'
    ) ?? false;
  const isAdmin = isOwner || isAdminMember;

  const boardDropdownItems = [
    {
      label: 'Edit board',
      onClick: handleEditBoard,
    },
    {
      label: 'Delete board',
      onClick: handleDeleteBoard,
      disabled: !isAdmin,
    },
  ];

  return (
    <>
      <Topbar
        title={title}
        members={members}
        onInvite={currentWorkspace ? handleInvite : undefined}
      />
      <div className="flex items-center gap-2">
        <Dropdown
          trigger={
            <button
              type="button"
              className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded ml-2"
              aria-label="Board options"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          }
          items={boardDropdownItems}
          align="right"
        />
      </div>
      {boardError && (
        <div className="flex items-center gap-2 text-sm text-rose-600">
          <span className="w-4 h-4">{boardError}</span>
        </div>
      )}
      {inviteModalOpen && (
        <InviteMemberModal
          workspaceId={workspaceId ?? ''}
          onClose={() => setInviteModalOpen(false)}
        />
      )}
      {editModalOpen && (
        <Modal isOpen={true} onClose={() => setEditModalOpen(false)} title="Edit Board">
          <form onSubmit={(e) => { e.preventDefault(); handleSaveBoard(); }} className="space-y-5">
            <div className="space-y-2">
              <label className="label">Board title</label>
              <Input
                label=""
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="label">Description</label>
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="block w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Background color</label>
              <div className="flex gap-2">
                {backgroundSwatches.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setEditBackground(color)}
                    className={`w-8 h-8 rounded-full border-2 ${editBackground === color ? 'ring-2 ring-offset-2 ring-indigo-500' : 'border-transparent'} hover:ring-2`}
                    style={{ backgroundColor: color }}
                    aria-label={`Background ${color}`}
                  />
                ))}
              </div>
            </div>
            {editError && (
              <div className="flex items-center gap-2 text-sm text-rose-600">
                <span className="w-4 h-4">{editError}</span>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="secondary" type="button" onClick={() => setEditModalOpen(false)} disabled={savingBoard}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingBoard} loading={savingBoard}>
                {savingBoard ? <>Saving...</> : <>Save Changes</>}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {/* Filter bar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            label=""
            value={filters.searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks…"
            className="pl-10"
          />
        </div>
        <select
          value={filters.priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'ALL')}
          className="px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="ALL">All priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Urgent">Urgent</option>
        </select>
        <select
          value={filters.assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value as string | 'ALL')}
          className="px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="ALL">All assignees</option>
          {currentWorkspace?.members.map((m) =>
            typeof m.user !== 'string' ? (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ) : null
          )}
        </select>
        {(filters.searchQuery !== '' || filters.priorityFilter !== 'ALL' || filters.assigneeFilter !== 'ALL') && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            <X className="w-3 h-3" /> Clear filters
          </button>
        )}
      </div>
    </>
  );
};

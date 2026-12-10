import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useBoardStore } from '@/store/boardStore';
import { AppShell } from '@/components/layout/AppShell';
import { BoardHeader } from '@/components/board/BoardHeader';
import { KanbanCanvas } from '@/components/board/KanbanCanvas';
import { Skeleton } from '@/components/ui/Skeleton';

export const BoardPage = () => {
  const { workspaceId, boardId } = useParams<{ workspaceId: string; boardId: string }>();
  const {
    currentBoard,
    currentWorkspace,
    loading,
    fetchLists,
    fetchTasks,
  } = useBoardStore();

  useEffect(() => {
    if (boardId) {
      fetchLists(boardId);
      fetchTasks(boardId);
    }
  }, [boardId, fetchLists, fetchTasks]);

  if (!workspaceId || !boardId) {
    return null;
  }

  // Loading skeletons until board data arrives
  if (loading.lists || loading.tasks) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <Skeleton width="64" height="64" className="rounded-full" />
          <p className="text-sm text-slate-500">Loading board...</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <BoardHeader
        title={currentBoard?.title ?? 'Board'}
        members={
          currentWorkspace?.members.map((m) =>
            typeof m.user === 'string' ? { email: m.user } : { name: m.user.name, email: m.user.email, avatar: m.user.avatar }
          ) ?? []
        }
      />
      <KanbanCanvas boardId={boardId} />
    </AppShell>
  );
};

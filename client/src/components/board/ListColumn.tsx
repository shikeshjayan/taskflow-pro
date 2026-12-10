import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MoreVertical } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { TaskCard } from '@/components/task/TaskCard';
import { Dropdown } from '@/components/ui/Dropdown';
import { Input } from '@/components/ui/Input';
import type { List, Task } from '@/types/index';

interface ListColumnProps {
  list: List;
}

export const ListColumn = ({ list }: ListColumnProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: list._id });

  const {
    tasks,
    loading,
    filters: { searchQuery, priorityFilter, assigneeFilter },
  } = useBoardStore();
  const { updateList, deleteList } = useBoardStore();

  // Non-destructive client-side filtering (underlying store tasks stay intact).
  const columnTasks = tasks
    .filter((task) => task.list === list._id)
    .filter((task) => {
      if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) {
        return false;
      }
      if (assigneeFilter !== 'ALL' && !task.assignees.includes(assigneeFilter)) {
        return false;
      }
      return true;
    })
    .sort((a: Task, b: Task) => a.position - b.position);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const [renameInput, setRenameInput] = useState(list.title);
  const [renameOpen, setRenameOpen] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const handleAddTask = () => {
    // Inline task composer not yet implemented per API_CONTRACT.md (TBD backend).
  };

  const handleRename = async (newTitle: string) => {
    setListError(null);
    const trimmed = newTitle.trim();
    if (!trimmed || trimmed === list.title) {
      setRenameOpen(false);
      return;
    }
    try {
      await updateList(list._id, { title: trimmed });
      setRenameOpen(false);
    } catch (err: unknown) {
      setListError(extractListError(err));
    } finally {
      setRenameOpen(false);
    }
  };

  const handleDeleteList = async () => {
    setListError(null);
    if (!window.confirm(`Are you sure you want to delete the list "${list.title}"?`)) {
      return;
    }
    try {
      await deleteList(list._id);
    } catch (err: unknown) {
      setListError(extractListError(err));
    }
  };

  const dropdownItems = [
    {
      label: 'Rename list',
      onClick: () => {
        setRenameInput(list.title);
        setRenameOpen(true);
      },
    },
    {
      label: 'Delete list',
      onClick: handleDeleteList,
      disabled: loading.deleteList,
    },
  ];

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="w-80 shrink-0 bg-slate-100 rounded-xl border border-slate-200 flex flex-col"
    >
      <div className="p-3 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900 truncate max-w-[140px]">
            {renameOpen ? (
              <Input
                label=""
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                onBlur={() => handleRename(renameInput)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleRename(renameInput);
                  }
                  if (e.key === 'Escape') {
                    setRenameOpen(false);
                  }
                }}
                autoFocus
                className="text-sm font-semibold text-slate-900 bg-transparent border-none focus:ring-0 p-0"
              />
            ) : (
              list.title
            )}
          </h3>
          <span className="text-xs text-slate-500 bg-slate-200 px-2 py-0.5 rounded">
            {columnTasks.length}
          </span>
        </div>
        {listError && (
          <div className="flex items-center gap-2 text-sm text-rose-600">
            <span className="w-4 h-4">{listError}</span>
          </div>
        )}
        <Dropdown
          trigger={
            <button
              type="button"
              className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded"
              aria-label="List options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          }
          items={dropdownItems}
          align="right"
        />
      </div>

      <div className="flex-1 p-3 overflow-y-auto min-h-[2rem]">
        {columnTasks.map((task) => (
          <TaskCard key={task._id} task={task} />
        ))}
      </div>

      <div className="p-3 border-t border-slate-200">
        <button
          type="button"
          onClick={handleAddTask}
          disabled={loading.createTask}
          className="w-full text-xs text-slate-500 hover:text-indigo-600 flex items-center gap-1"
        >
          <span className="w-3 h-3 rounded-full bg-slate-300" />{' '}
          + Add a card
        </button>
      </div>
    </div>
  );
};

function extractListError(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { data?: { message?: string } } }).response;
    if (response?.data?.message) {
      return response.data.message;
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Failed to update list.';
}

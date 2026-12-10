import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { Button } from '@/components/ui/Button';

interface AddListProps {
  boardId: string;
}

export const AddList = ({ boardId }: AddListProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const { createList, loading } = useBoardStore();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsAdding(false);
    await createList({ title: title.trim(), boardId });
    setTitle('');
  };

  if (isAdding) {
    return (
      <div className="w-80 shrink-0 bg-slate-100 rounded-xl border border-slate-200 border-dashed flex flex-col">
        <div className="p-3">
          <form onSubmit={handleCreate} className="space-y-2">
            <input
              type="text"
              autoFocus
              className="w-full px-2 py-1 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="List title"
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={loading.createList}>
                Add List
              </Button>
              <Button variant="secondary" type="button" onClick={() => setIsAdding(false)} disabled={loading.createList}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-80 shrink-0 bg-slate-100 rounded-xl border border-slate-200 border-dashed flex flex-col items-center justify-center p-6 hover:bg-slate-200 cursor-pointer transition-colors"
      onClick={() => setIsAdding(true)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setIsAdding(true);
        }
      }}
    >
      <Plus className="w-5 h-5 text-slate-400" />
      <p className="mt-1 text-xs text-slate-500">+ Add another list</p>
    </div>
  );
};

import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

const BACKGROUND_SWATCHES = ['#4F46E5', '#0F766E', '#B45309', '#DB2777', '#2563EB', '#16A34A'];

interface CreateBoardModalProps {
  workspaceId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const CreateBoardModal = ({ workspaceId, isOpen, onClose }: CreateBoardModalProps) => {
  const navigate = useNavigate();
  const { createBoard, setCurrentBoard, loading } = useBoardStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [background, setBackground] = useState(BACKGROUND_SWATCHES[0]);
  const [error, setError] = useState<string | null>(null);

  const creating = loading.createBoard ?? false;

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setBackground(BACKGROUND_SWATCHES[0]);
    setError(null);
  };

  const handleClose = () => {
    if (creating) {
      return;
    }
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Board title is required.');
      return;
    }

    try {
      const board = await createBoard({
        title: trimmedTitle,
        description: description.trim() ? description.trim() : undefined,
        workspaceId,
        background,
      });
      setCurrentBoard(board);
      resetForm();
      onClose();
      navigate(`/workspace/${workspaceId}/board/${board._id}`);
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : 'Failed to create board.';
      setError(typeof message === 'string' ? message : 'Failed to create board.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create Board">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label className="label">Board title</label>
          <Input
            label=""
            placeholder="e.g. Sprint 12"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <label className="label">Description (optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="block w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
            rows={3}
            placeholder="What is this board for?"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Background color</label>
          <div className="flex gap-2">
            {BACKGROUND_SWATCHES.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setBackground(color)}
                className={`w-8 h-8 rounded-full border-2 ${
                  background === color
                    ? 'ring-2 ring-offset-2 ring-indigo-500 border-transparent'
                    : 'border-transparent'
                } hover:ring-2`}
                style={{ backgroundColor: color }}
                aria-label={`Background ${color}`}
                aria-pressed={background === color}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-rose-600">
            <span className="w-4 h-4">{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="secondary" type="button" onClick={handleClose} disabled={creating}>
            Cancel
          </Button>
          <Button type="submit" disabled={creating} loading={creating}>
            <Plus className="w-4 h-4 mr-2" /> Create Board
          </Button>
        </div>
      </form>
    </Modal>
  );
};

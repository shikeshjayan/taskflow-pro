import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface CreateWorkspaceProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateWorkspace = ({ isOpen, onClose, onSuccess }: CreateWorkspaceProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { createWorkspace } = useBoardStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Workspace title is required.');
      return;
    }

    setLoading(true);
    try {
      await createWorkspace({
        title: title.trim(),
        description: description.trim() ? description.trim() : undefined,
      });
      setTitle('');
      setDescription('');
      onClose();
      onSuccess();
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : 'Failed to create workspace.';
      setError(typeof message === 'string' ? message : 'Failed to create workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Workspace">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Workspace title"
          placeholder="e.g. Marketing Team"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={error ?? undefined}
          required
          autoFocus
        />
        <Input
          label="Description (optional)"
          placeholder="What is this workspace for?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {error && (
          <div className="flex items-center gap-2 text-sm text-rose-600">
            <span className="w-4 h-4">{error}</span>
          </div>
        )}
        <div className="flex items-center gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading} loading={loading}>
            <Plus className="w-4 h-4 mr-2" /> Create
          </Button>
        </div>
      </form>
    </Modal>
  );
};

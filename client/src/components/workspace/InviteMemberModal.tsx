import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface InviteMemberModalProps {
  workspaceId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export const InviteMemberModal = ({
  workspaceId,
  onClose,
  onSuccess,
}: InviteMemberModalProps) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Admin' | 'Member'>('Member');
  const [error, setError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);

  const { inviteMember } = useBoardStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError('Email is required.');
      return;
    }

    setInviting(true);
    try {
      await inviteMember(workspaceId, { email, role });
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : 'Failed to invite member.';
      setError(typeof message === 'string' ? message : 'Failed to invite member.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Invite Member">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label className="label">Email address</label>
          <Input
            label=""
            type="email"
            placeholder="jane@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="space-y-2">
          <label className="label">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'Admin' | 'Member')}
            className="block w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="Member">
              <ShieldCheck className="w-3 h-3 mr-2" /> Member
            </option>
            <option value="Admin">
              <ShieldCheck className="w-3 h-3 mr-2" /> Admin
            </option>
          </select>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-rose-600">
            <span className="w-4 h-4">{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="secondary" type="button" onClick={onClose} disabled={inviting}>
            Cancel
          </Button>
          <Button type="submit" disabled={inviting} loading={inviting}>
            {inviting ? <>Inviting...</> : <>Invite Member</>}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

import { Users, WifiOff } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

interface TopbarProps {
  title: string;
  members?: Array<{ name?: string; email?: string; avatar?: string }>;
  onInvite?: () => void;
}

export const Topbar = ({ title, members, onInvite }: TopbarProps) => {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-200 bg-white">
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <WifiOff className="w-3 h-3 mr-1" />
          <span>Offline / REST only</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {members && members.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Members</span>
            <div className="flex items-center gap-1 -space-x-2">
              {members.map((member, index) => (
                <Avatar
                  key={member.email ?? index}
                  name={member.name}
                  src={member.avatar}
                  size="sm"
                  className="border border-white"
                />
              ))}
            </div>
          </div>
        )}
        {onInvite && (
          <button
            type="button"
            onClick={onInvite}
            className="btn-primary"
            aria-label="Invite members"
          >
            <Users className="w-4 h-4 mr-2" />
            Invite
          </button>
        )}
      </div>
    </div>
  );
};

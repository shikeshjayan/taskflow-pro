import { Users } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { useAuthStore } from '@/store/authStore';
import type { Workspace, WorkspaceMember } from '@/types/index';
import { getUserRoleInWorkspace } from '@/utils/workspaceHelpers';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';

interface WorkspaceCardProps {
  workspace: Workspace;
  onClick?: () => void;
}

export const WorkspaceCard = ({ workspace, onClick }: WorkspaceCardProps) => {
  const { user } = useAuthStore();
  const { currentWorkspace, setCurrentWorkspace } = useBoardStore();

  const role = getUserRoleInWorkspace(workspace, user?._id);
  const isActive = currentWorkspace?._id === workspace._id;
  const memberCount = workspace.members.length;
  const recentMembers = workspace.members.slice(0, 3);

  const handleClick = () => {
    onClick?.();
    setCurrentWorkspace(workspace);
  };

  const getMemberName = (member: WorkspaceMember): string => {
    if (typeof member.user === 'string') {
      return member.user.slice(0, 8);
    }
    return member.user.name;
  };

  const getMemberAvatar = (member: WorkspaceMember): string | undefined => {
    if (typeof member.user === 'string') {
      return undefined;
    }
    return member.user.avatar;
  };

  return (
    <div
      className={`card cursor-pointer group hover:shadow-md transition-shadow ${
        isActive ? 'ring-2 ring-indigo-500' : ''
      }`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-pressed={isActive}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-900">{workspace.title}</h3>
          <Badge variant={role}>{role}</Badge>
        </div>
        {workspace.description && (
          <p className="text-sm text-slate-500 mb-4 line-clamp-2">{workspace.description}</p>
        )}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <Users className="w-3 h-3" />
          <span>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
        </div>
        <div className="flex gap-1">
          {recentMembers.map((member) => (
            <Avatar
              key={typeof member.user === 'string' ? member.user : member.user._id}
              name={getMemberName(member)}
              src={getMemberAvatar(member)}
              size="sm"
              className="border border-white"
            />
          ))}
          {memberCount > 3 && (
            <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] text-slate-500">
              +{memberCount - 3}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

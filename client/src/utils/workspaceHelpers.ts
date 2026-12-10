import type { User, Workspace } from '@/types/index';

type UserRef = string | User | null | undefined;

/**
 * Backend responses are inconsistent: freshly created workspaces return raw
 * ObjectId strings, while list/invite responses populate `owner` and
 * `members.user` with user objects. Normalize both to a plain id.
 */
const resolveUserId = (ref: UserRef): string | undefined => {
  if (!ref) {
    return undefined;
  }
  return typeof ref === 'string' ? ref : ref._id;
};

/**
 * Resolve the current user's role in a workspace.
 * Admins are the workspace owner or a member entry with role `Admin`.
 */
export const getUserRoleInWorkspace = (
  workspace: Workspace,
  userId?: string
): 'Admin' | 'Member' => {
  if (!userId) {
    return 'Member';
  }

  if (resolveUserId(workspace.owner) === userId) {
    return 'Admin';
  }

  const member = workspace.members.find(
    (entry) => resolveUserId(entry.user) === userId
  );

  return member?.role === 'Admin' ? 'Admin' : 'Member';
};

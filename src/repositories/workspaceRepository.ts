import Workspace, { IWorkspace } from "../models/Workspace";

interface WorkspaceMemberInput {
  user: IWorkspace["members"][number]["user"];
  role: "Admin" | "Member";
}

export const createWorkspaceRepo = async (workspaceData: Partial<IWorkspace>) => {
  const workspace = new Workspace(workspaceData);
  return await workspace.save();
};

export const findWorkspacesByUserIdRepo = async (userId: string) => {
  // A user can see a workspace as its owner or as an invited member.
  return await Workspace.find({
    $or: [{ owner: userId }, { "members.user": userId }],
  })
    .populate("owner", "name email")
    .populate("members.user", "name email avatar")
    .sort({ createdAt: -1 });
};

export const findWorkspaceByIdRepo = async (workspaceId: string) => {
  return await Workspace.findById(workspaceId).populate("members.user", "name email avatar");
};

/**
 * Atomically adds a member. The filter makes the operation idempotent.
 * Returns null when the user is already a member.
 */
export const addWorkspaceMemberRepo = async (workspaceId: string, member: WorkspaceMemberInput) => {
  return await Workspace.findOneAndUpdate(
    { _id: workspaceId, "members.user": { $ne: member.user } },
    { $addToSet: { members: member } },
    { new: true }
  )
    .populate("owner", "name email")
    .populate("members.user", "name email avatar");
};

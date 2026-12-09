import mongoose from "mongoose";
import Workspace, {
  IWorkspace,
  IWorkspaceMember,
} from "../models/Workspace";

export interface CreateWorkspaceRepoInput {
  title: string;
  description?: string;
  owner: mongoose.Types.ObjectId;
  members: IWorkspaceMember[];
}

export const createWorkspaceRepo = async (
  workspaceData: CreateWorkspaceRepoInput
): Promise<IWorkspace> => {
  const workspace = new Workspace(workspaceData);
  return await workspace.save();
};

export const findWorkspacesByUserIdRepo = async (
  userId: string
): Promise<IWorkspace[]> => {
  // A user can see a workspace as its owner or as an invited member.
  return await Workspace.find({
    $or: [{ owner: userId }, { "members.user": userId }],
  })
    .populate("owner", "name email")
    .populate("members.user", "name email avatar")
    .sort({ createdAt: -1 });
};

export const findWorkspaceByIdRepo = async (
  workspaceId: string
): Promise<IWorkspace | null> => {
  return await Workspace.findById(workspaceId).populate(
    "members.user",
    "name email avatar"
  );
};

/**
 * Atomically adds a member. The `members.user: { $ne }` filter makes the
 * operation idempotent, so a concurrent duplicate invite cannot insert the
 * same user twice. Returns null when the user is already a member.
 */
export const addWorkspaceMemberRepo = async (
  workspaceId: string,
  member: IWorkspaceMember
): Promise<IWorkspace | null> => {
  return await Workspace.findOneAndUpdate(
    { _id: workspaceId, "members.user": { $ne: member.user } },
    { $addToSet: { members: member } },
    { new: true }
  )
    .populate("owner", "name email")
    .populate("members.user", "name email avatar");
};

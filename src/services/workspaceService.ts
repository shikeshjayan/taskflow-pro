import mongoose from "mongoose";
import {
  createWorkspaceRepo,
  findWorkspacesByUserIdRepo,
  findWorkspaceByIdRepo,
} from "../repositories/workspaceRepository";
import { findUserByEmail } from "../repositories/userRepository";

interface CreateWorkspaceInput {
  title: string;
  description?: string;
  userId: string;
}

export const createWorkspaceService = async ({
  title,
  description,
  userId,
}: CreateWorkspaceInput) => {
  const ownerObjectId = new mongoose.Types.ObjectId(userId);

  // Owner is also an Admin member so they can manage the workspace.
  const newWorkspace = await createWorkspaceRepo({
    title,
    description,
    owner: ownerObjectId,
    members: [{ user: ownerObjectId, role: "Admin" }],
  });

  return newWorkspace;
};

export const getUserWorkspacesService = async (userId: string) => {
  return await findWorkspacesByUserIdRepo(userId);
};

export const inviteMemberService = async (
  workspaceId: string,
  adminId: string,
  memberEmail: string
) => {
  const workspace = await findWorkspaceByIdRepo(workspaceId);
  if (!workspace) {
    const err: any = new Error("Workspace not found");
    err.status = 404;
    throw err;
  }

  // Only an Admin of this workspace may invite new members.
  const requester = workspace.members.find(
    (m) => String(m.user._id) === adminId
  );
  if (!requester || requester.role !== "Admin") {
    const err: any = new Error("Only workspace Admins can invite new members");
    err.status = 403;
    throw err;
  }

  const userToInvite = await findUserByEmail(memberEmail);
  if (!userToInvite) {
    const err: any = new Error("No user found with this email");
    err.status = 404;
    throw err;
  }

  // Prevent duplicate membership.
  const isAlreadyMember = workspace.members.some(
    (m) => String(m.user._id) === String(userToInvite._id)
  );
  if (isAlreadyMember) {
    const err: any = new Error("User is already a member of this workspace");
    err.status = 409;
    throw err;
  }

  workspace.members.push({
    user: userToInvite._id as mongoose.Types.ObjectId,
    role: "Member",
  });

  await workspace.save();
  return workspace;
};

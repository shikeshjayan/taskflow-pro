import mongoose from "mongoose";
import {
  createWorkspaceRepo,
  findWorkspacesByUserIdRepo,
  findWorkspaceByIdRepo,
  addWorkspaceMemberRepo,
} from "../repositories/workspaceRepository";
import { findUserByEmail } from "../repositories/userRepository";
import { AppError } from "../utills/AppError";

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
  memberEmail: string,
  role: "Admin" | "Member" = "Member"
) => {
  const workspace = await findWorkspaceByIdRepo(workspaceId);
  if (!workspace) {
    throw new AppError("Workspace not found", 404);
  }

  // Only an Admin of this workspace may invite new members. `user` is
  // populated here, and can be null if the account was deleted.
  const requester = workspace.members.find(
    (member) => member.user && String(member.user._id) === adminId
  );
  if (!requester || requester.role !== "Admin") {
    throw new AppError("Only workspace Admins can invite new members", 403);
  }

  const userToInvite = await findUserByEmail(memberEmail);
  if (!userToInvite) {
    throw new AppError("No user found with this email", 404);
  }

  // Fast path for the common case; the repository re-checks atomically below.
  const isAlreadyMember = workspace.members.some(
    (member) =>
      member.user && String(member.user._id) === String(userToInvite._id)
  );
  if (isAlreadyMember) {
    throw new AppError("User is already a member of this workspace", 409);
  }

  const updatedWorkspace = await addWorkspaceMemberRepo(workspaceId, {
    user: userToInvite._id as unknown as mongoose.Types.ObjectId,
    role,
  });
  if (!updatedWorkspace) {
    // The atomic filter fails for two reasons: the user was added by a
    // concurrent request, or the workspace was deleted in the meantime.
    const workspaceStillExists = await findWorkspaceByIdRepo(workspaceId);
    if (!workspaceStillExists) {
      throw new AppError("Workspace not found", 404);
    }
    throw new AppError("User is already a member of this workspace", 409);
  }

  return updatedWorkspace;
};

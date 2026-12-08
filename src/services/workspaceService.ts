import mongoose from "mongoose";
import {
  addWorkspaceMemberRepo,
  createWorkspaceRepo,
  findWorkspaceByIdRepo,
  findWorkspacesByUserIdRepo,
} from "../repositories/workspaceRepository";
import { findUserByEmail } from "../repositories/userRepository";
import { AppError } from "../utills/AppError";

interface CreateWorkspaceInput {
  title: string;
  description?: string;
  userId: string;
}

const getMemberId = (user: unknown): string => {
  if (!user) return "";
  if (typeof user === "object" && user !== null && "_id" in (user as Record<string, unknown>)) {
    return String((user as { _id: unknown })._id);
  }
  return String(user);
};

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

  // Only an Admin of this workspace may invite new members.
  const requester = workspace.members.find((member) => getMemberId(member.user as unknown) === adminId);
  if (!requester || requester.role !== "Admin") {
    throw new AppError("Only workspace Admins can invite new members", 403);
  }

  const userToInvite = await findUserByEmail(memberEmail);
  if (!userToInvite) {
    throw new AppError("No user found with this email", 404);
  }

  // Fast path for the common case; the repository re-checks atomically below.
  const isAlreadyMember = workspace.members.some(
    (member) => getMemberId(member.user as unknown) === String(userToInvite._id)
  );
  if (isAlreadyMember) {
    throw new AppError("User is already a member of this workspace", 409);
  }

  const updatedWorkspace = await addWorkspaceMemberRepo(workspaceId, {
    user: userToInvite._id as unknown as mongoose.Types.ObjectId,
    role,
  });

  if (!updatedWorkspace) {
    const workspaceStillExists = await findWorkspaceByIdRepo(workspaceId);
    if (!workspaceStillExists) {
      throw new AppError("Workspace not found", 404);
    }
    throw new AppError("User is already a member of this workspace", 409);
  }

  return updatedWorkspace;
};

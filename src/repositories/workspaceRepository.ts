import Workspace, { IWorkspace } from "../models/Workspace";

export const createWorkspaceRepo = async (
  workspaceData: Partial<IWorkspace>
): Promise<IWorkspace> => {
  const workspace = new Workspace(workspaceData);
  return await workspace.save();
};

export const findWorkspacesByUserIdRepo = async (
  userId: string
): Promise<IWorkspace[]> => {
  return await Workspace.find({ "members.user": userId })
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

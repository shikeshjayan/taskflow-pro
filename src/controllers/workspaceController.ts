import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import {
  createWorkspaceService,
  getUserWorkspacesService,
  inviteMemberService,
} from "../services/workspaceService";

const getStatus = (error: any): number => {
  if (typeof error?.status === "number") return error.status;
  return 500;
};

export const createWorkspace = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { title, description } = req.body;
    const userId = String(req.user?._id);

    const workspace = await createWorkspaceService({ title, description, userId });
    res.status(201).json({ success: true, data: workspace });
  } catch (error: any) {
    const status = getStatus(error);
    res
      .status(status >= 400 && status < 600 ? status : 500)
      .json({ success: false, message: error?.message || "Failed to create workspace" });
  }
};

export const getMyWorkspaces = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = String(req.user?._id);
    const workspaces = await getUserWorkspacesService(userId);
    res.status(200).json({ success: true, data: workspaces });
  } catch (error: any) {
    const status = getStatus(error);
    res
      .status(status >= 400 && status < 600 ? status : 500)
      .json({ success: false, message: error?.message || "Failed to fetch workspaces" });
  }
};

export const inviteMember = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const workspaceId = String(req.params.id);
    const adminId = String(req.user?._id);
    const { email } = req.body;

    const updatedWorkspace = await inviteMemberService(workspaceId, adminId, email);
    res.status(200).json({
      success: true,
      message: "Member invited successfully",
      data: updatedWorkspace,
    });
  } catch (error: any) {
    const status = getStatus(error);
    res
      .status(status >= 400 && status < 600 ? status : 500)
      .json({ success: false, message: error?.message || "Failed to invite member" });
  }
};

import { NextFunction, Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import {
  createWorkspaceService,
  getUserWorkspacesService,
  inviteMemberService,
} from "../services/workspaceService";
import { AppError } from "../utills/AppError";

interface CreateWorkspaceBody {
  title: string;
  description?: string;
}

interface InviteMemberBody {
  email: string;
  role?: "Admin" | "Member";
}

const getUserId = (req: AuthRequest): string => {
  const userId = req.user?._id;
  if (!userId) {
    // `protect` runs first, so this only fires if a route is mounted without it.
    throw new AppError("Not authorized", 401);
  }
  return String(userId);
};

export const createWorkspace = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, description } = req.body as CreateWorkspaceBody;
    const userId = getUserId(req);

    const workspace = await createWorkspaceService({ title, description, userId });
    res.status(201).json({ success: true, data: workspace });
  } catch (error) {
    next(error);
  }
};

export const getMyWorkspaces = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getUserId(req);
    const workspaces = await getUserWorkspacesService(userId);
    res.status(200).json({ success: true, data: workspaces });
  } catch (error) {
    next(error);
  }
};

export const inviteMember = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const workspaceId = String(req.params.id);
    const adminId = getUserId(req);
    const { email, role } = req.body as InviteMemberBody;

    const updatedWorkspace = await inviteMemberService(
      workspaceId,
      adminId,
      email,
      role
    );
    res.status(200).json({
      success: true,
      message: "Member invited successfully",
      data: updatedWorkspace,
    });
  } catch (error) {
    next(error);
  }
};

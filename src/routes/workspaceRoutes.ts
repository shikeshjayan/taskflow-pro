import express from "express";
import {
  createWorkspace,
  getMyWorkspaces,
  inviteMember,
} from "../controllers/workspaceController";
import { protect } from "../middleware/authMiddleware";
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  validate,
  validateId,
} from "../validators/workspaceValidators";

const router = express.Router();

// Every workspace route requires a valid access token.
router.use(protect);

router.post("/", validate(createWorkspaceSchema), createWorkspace);
router.get("/", getMyWorkspaces);
router.post("/:id/invite", validateId, validate(inviteMemberSchema), inviteMember);

export default router;

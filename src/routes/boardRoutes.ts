import express from "express";
import {
  createBoard,
  deleteBoard,
  getBoardById,
  getBoardsByWorkspace,
  updateBoard,
} from "../controllers/boardController";
import { protect } from "../middleware/authMiddleware";
import {
  createBoardSchema,
  updateBoardSchema,
  validate,
  validateObjectIdParam,
} from "../validators/boardValidators";

const router = express.Router();

// Every board route requires a valid access token.
router.use(protect);

router.post("/", validate(createBoardSchema), createBoard);
router.get(
  "/workspace/:workspaceId",
  validateObjectIdParam("workspaceId"),
  getBoardsByWorkspace
);
router.get("/:id", validateObjectIdParam("id"), getBoardById);
router.patch(
  "/:id",
  validateObjectIdParam("id"),
  validate(updateBoardSchema),
  updateBoard
);
router.delete("/:id", validateObjectIdParam("id"), deleteBoard);

export default router;

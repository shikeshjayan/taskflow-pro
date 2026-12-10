import express from "express";
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasksByBoard,
  moveTask,
  updateTask,
} from "../controllers/taskController";
import { protect } from "../middleware/authMiddleware";
import {
  createTaskSchema,
  moveTaskSchema,
  updateTaskSchema,
  validate,
  validateObjectIdParam,
} from "../validators/taskValidators";

const router = express.Router();

// Every task route requires a valid access token.
router.use(protect);

router.post("/", validate(createTaskSchema), createTask);
router.get("/board/:boardId", validateObjectIdParam("boardId"), getTasksByBoard);
router.patch("/:id/move", validateObjectIdParam("id"), validate(moveTaskSchema), moveTask);
router.get("/:id", validateObjectIdParam("id"), getTaskById);
router.patch("/:id", validateObjectIdParam("id"), validate(updateTaskSchema), updateTask);
router.delete("/:id", validateObjectIdParam("id"), deleteTask);

export default router;

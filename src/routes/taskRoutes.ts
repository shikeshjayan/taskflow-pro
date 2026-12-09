import express from "express";
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasksByBoard,
  moveTask,
  updateTask,
} from "../controllers/taskController";
import {
  addComment,
  deleteComment,
  getTaskActivities,
  getTaskComments,
  updateComment,
} from "../controllers/commentController";
import { protect } from "../middleware/authMiddleware";
import {
  createTaskSchema,
  moveTaskSchema,
  updateTaskSchema,
  validate,
  validateObjectIdParam,
} from "../validators/taskValidators";
import {
  commentBodySchema,
  validate as validateComment,
  validateObjectIdParam as validateCommentObjectIdParam,
} from "../validators/commentValidators";

const router = express.Router();

// Every task route requires a valid access token.
router.use(protect);

router.post("/", validate(createTaskSchema), createTask);
router.get("/board/:boardId", validateObjectIdParam("boardId"), getTasksByBoard);
router.patch("/:id/move", validateObjectIdParam("id"), validate(moveTaskSchema), moveTask);
router.get("/:id", validateObjectIdParam("id"), getTaskById);
router.patch("/:id", validateObjectIdParam("id"), validate(updateTaskSchema), updateTask);
router.delete("/:id", validateObjectIdParam("id"), deleteTask);

router.post("/:taskId/comments", validateCommentObjectIdParam("taskId"), validateComment(commentBodySchema), addComment);
router.get("/:taskId/comments", validateCommentObjectIdParam("taskId"), getTaskComments);
router.patch("/comments/:commentId", validateCommentObjectIdParam("commentId"), validateComment(commentBodySchema), updateComment);
router.delete("/comments/:commentId", validateCommentObjectIdParam("commentId"), deleteComment);
router.get("/:taskId/activity", validateCommentObjectIdParam("taskId"), getTaskActivities);

export default router;

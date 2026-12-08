import express from "express";
import {
  createList,
  deleteList,
  getListsByBoard,
  reorderLists,
  updateList,
} from "../controllers/listController";
import { protect } from "../middleware/authMiddleware";
import {
  createListSchema,
  reorderListsSchema,
  updateListSchema,
  validate,
  validateObjectIdParam,
} from "../validators/listValidators";

const router = express.Router();

// Every list route requires a valid access token.
router.use(protect);

router.post("/", validate(createListSchema), createList);
router.get("/board/:boardId", validateObjectIdParam("boardId"), getListsByBoard);
router.patch("/reorder", validate(reorderListsSchema), reorderLists);
router.patch("/:id", validateObjectIdParam("id"), validate(updateListSchema), updateList);
router.delete("/:id", validateObjectIdParam("id"), deleteList);

export default router;

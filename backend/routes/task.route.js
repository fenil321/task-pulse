import express from "express";
import { authJwt } from "../middleware/authJwt.js";
import { requireRole } from "../middleware/rbac.js";

import {
  createTask,
  listProjectTasks,
  getTaskDetail,
  updateTask,
  deleteTask,
  addComment,
} from "../controller/task.controller.js";

const router = express.Router({ mergeParams: true });

router.use(authJwt);

router.get(
  "/projects/:projectId/tasks",
  requireRole("viewer"),
  listProjectTasks,
);
router.post("/projects/:projectId/tasks", requireRole("member"), createTask);
router.get("/tasks/:taskId", requireRole("viewer"), getTaskDetail);
router.patch("/tasks/:taskId", requireRole("member"), updateTask);
router.delete("/tasks/:taskId", requireRole("admin"), deleteTask);
router.post("/tasks/:taskId/comments", requireRole("member"), addComment);

export default router;

import express from "express";
import {
  createProject,
  listProjects,
  updateProject,
  deleteProject,
} from "../controller/project.controller.js";
import { authJwt } from "../middleware/authJwt.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router({ mergeParams: true });

router.use(authJwt);

router.get("/", requireRole("viewer"), listProjects);
router.post("/", requireRole("member"), createProject);
router.patch("/:projectId", requireRole("admin"), updateProject);
router.delete("/:projectId", requireRole("admin"), deleteProject);

export default router;

import express from "express";
import { authJwt } from "../middleware/authJwt.js";
import {
  createWorkspace,
  listMyWorkspaces,
  getWorkspaceMember,
  addWorkspaceMember,
  updateWorkspace,
  deleteWorkspace,
  leaveWorkspace,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
} from "../controller/workspace.controller.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router();
router.use(authJwt);

router.post("/", createWorkspace);
router.get("/", listMyWorkspaces);
router.patch("/:workspaceId", requireRole("admin"), updateWorkspace);
router.delete("/:workspaceId", requireRole("admin"), deleteWorkspace);
router.post("/:workspaceId/leave", requireRole("viewer"), leaveWorkspace);

router.get("/:workspaceId/members", requireRole("viewer"), getWorkspaceMember);
router.post("/:workspaceId/members", requireRole("admin"), addWorkspaceMember);

router.put(
  "/:workspaceId/members/:memberId",
  requireRole("admin"),
  updateWorkspaceMemberRole,
);
router.delete(
  "/:workspaceId/members/:memberId",
  requireRole("admin"),
  removeWorkspaceMember,
);

export default router;

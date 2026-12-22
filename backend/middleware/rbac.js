import Workspace from "../models/workspace.model.js";

const ROLE_RANK = { viewer: 1, member: 2, admin: 3 };

export function requireRole(minRole = "viewer") {
  return async (req, res, next) => {
    try {
      const workspaceId =
        req.params.workspaceId || req.body.workspaceId || req.query.workspaceId;
      if (!workspaceId) {
        return res.status(400).json({ message: "Workspace ID is required" });
      }

      const workspace =
        await Workspace.findById(workspaceId).populate("owner members.user");

      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      if (workspace.owner._id.toString() === req.user.id) {
        req.workspaceRole = "admin";
        return next();
      }

      const member = workspace.members.find(
        (m) => m.user._id.toString() === req.user.id,
      );

      if (!member) {
        return res.status(403).json({ message: "Access denied" });
      }

      if (ROLE_RANK[member.role] < ROLE_RANK[minRole]) {
        return res
          .status(403)
          .json({ message: "Forbidden || Insufficient role" });
      }
      req.workspaceRole = member.role;
      return next();
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  };
}

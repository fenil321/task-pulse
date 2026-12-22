import mongoose from "mongoose";
import { z } from "zod";
import Workspace from "../models/workspace.model.js";
import User from "../models/user.model.js";
import Project from "../models/project.model.js";

const createWorkspaceSchema = z.object({
  name: z.string().min(1, "Workspace name is required").max(80),
  slug: z
    .string()
    .min(1, "Workspace slug is required")
    .max(80)
    .regex(
      /^[a-zA-Z0-9-]+$/,
      "Workspace slug must contain only letters, numbers, and hyphens",
    ),
});

const addMemberSchema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});

const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  slug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9-]+$/)
    .optional(),
});

const updateMemberRoleSchema = z.object({
  role: z.enum(["admin", "member", "viewer"]),
});

export async function createWorkspace(req, res, next) {
  try {
    const parsed = createWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const ownerId = new mongoose.Types.ObjectId(req.user.id);
    const workspace = await Workspace.create({
      name: parsed.data.name,
      slug: parsed.data.slug.toLowerCase(),
      owner: ownerId,
      members: [{ user: ownerId, role: "admin" }],
    });
    return res
      .status(201)
      .json({ message: "Workspace created successfully", workspace });
  } catch (error) {
    console.error("CREATE_WORKSPACE_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function listMyWorkspaces(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const workspaces = await Workspace.find({
      $or: [{ owner: userId }, { "members.user": userId }],
    })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ workspaces });
  } catch (error) {
    console.error("ADD_WORKSPACE_MEMBER_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function getWorkspaceMember(req, res, next) {
  try {
    const workspaceId = new mongoose.Types.ObjectId(req.params.workspaceId);
    const member = await Workspace.aggregate([
      { $match: { _id: workspaceId } },
      { $unwind: "$members" },
      {
        $lookup: {
          from: "users",
          localField: "members.user",
          foreignField: "_id",
          as: "memberDetails",
        },
      },
      { $unwind: "$memberDetails" },
      {
        $project: {
          _id: 0,
          userId: "$memberDetails._id",
          name: "$memberDetails.name",
          email: "$memberDetails.email",
          avatar: "$memberDetails.avatar",
          role: "$members.role",
        },
      },
    ]);
    return res.status(200).json({ member });
  } catch (error) {
    console.error("GET_WORKSPACE_MEMBER_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function addWorkspaceMember(req, res, next) {
  try {
    const parsed = addMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }
    const targetUser = await User.findOne({
      email: parsed.data.email.toLowerCase(),
    }).select("_id");

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    const existingMember = workspace.members.findIndex(
      (member) => member.user.toString() === targetUser._id.toString(),
    );
    if (existingMember !== -1) {
      return res
        .status(400)
        .json({ message: "User is already a member of this workspace" });
    } else {
      workspace.members.push({ user: targetUser._id, role: parsed.data.role });
      await workspace.save();
      return res.status(200).json({ message: "Member added successfully" });
    }
  } catch (error) {
    console.error("ADD_WORKSPACE_MEMBER_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function updateWorkspace(req, res, next) {
  try {
    const parsed = updateWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const updates = {};
    if (parsed.data.name) {
      updates.name = parsed.data.name.trim();
    }
    if (parsed.data.slug) {
      updates.slug = parsed.data.slug.toLowerCase().trim();
    }

    const workspace = await Workspace.findByIdAndUpdate(
      req.params.workspaceId,
      { $set: updates },
      { new: true },
    );
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    return res.status(200).json({ workspace });
  } catch (error) {
    console.error("UPDATE_WORKSPACE_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function deleteWorkspace(req, res) {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    if (workspace.owner.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: "Only the workspace owner can delete it" });
    }

    await Project.deleteMany({ workspace: workspace._id });
    await workspace.deleteOne();

    return res.status(200).json({ message: "Workspace deleted" });
  } catch (error) {
    console.error("DELETE_WORKSPACE_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function leaveWorkspace(req, res) {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    if (workspace.owner.toString() === req.user.id) {
      return res.status(400).json({
        message: "Workspace owner cannot leave; transfer ownership or delete",
      });
    }

    workspace.members = workspace.members.filter(
      (m) => m.user.toString() !== req.user.id,
    );
    await workspace.save();

    return res.status(200).json({ message: "Left workspace" });
  } catch (error) {
    console.error("LEAVE_WORKSPACE_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function updateWorkspaceMemberRole(req, res) {
  try {
    const parsed = updateMemberRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    const { memberId } = req.params;
    if (workspace.owner.toString() === memberId) {
      return res.status(400).json({ message: "Cannot change owner role" });
    }

    const member = workspace.members.find(
      (m) => m.user.toString() === memberId,
    );
    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }

    member.role = parsed.data.role;
    await workspace.save();

    return res
      .status(200)
      .json({ member: { userId: memberId, role: member.role } });
  } catch (error) {
    console.error("UPDATE_MEMBER_ROLE_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function removeWorkspaceMember(req, res) {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    const { memberId } = req.params;
    if (workspace.owner.toString() === memberId) {
      return res.status(400).json({ message: "Cannot remove workspace owner" });
    }

    const before = workspace.members.length;
    workspace.members = workspace.members.filter(
      (m) => m.user.toString() !== memberId,
    );
    if (workspace.members.length === before) {
      return res.status(404).json({ message: "Member not found" });
    }

    await workspace.save();
    return res.status(200).json({ message: "Member removed" });
  } catch (error) {
    console.error("REMOVE_MEMBER_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// $match => where clause to filter the workspace by its ID. It matches the workspace document with the specified workspaceId.
// $unwind => deconstructs the members array field from the workspace document, creating a separate document for each member. This allows us to work with individual members in the next stages of the aggregation pipeline.
// $lookup => performs a left outer join with the users collection. It matches the members.user field (which contains user IDs) with the _id field in the users collection. The resulting member details are stored in a new array field called memberDetails.
// $project => reshapes the output document to include only the desired fields. It selects the userId, name, email, avatar, and role of each member, while excluding the _id field from the output.

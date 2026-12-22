import mongoose from "mongoose";
import { z } from "zod";
import Project from "../models/project.model.js";

const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required").max(80),
  key: z
    .string()
    .min(2, "Project key is required")
    .max(10)
    .regex(
      /^[A-Z0-9]+$/,
      "Project key must contain only uppercase letters and numbers",
    ),
  description: z.string().max(500).optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(1, "Project name is required").max(80).optional(),
  description: z.string().max(500).optional(),
  status: z.enum(["active", "archived"]).optional(),
});

export async function createProject(req, res, next) {
  try {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      const message =
        parsed.error?.issues?.[0]?.message ??
        parsed.error?.errors?.[0]?.message ??
        "Invalid project payload";
      return res.status(400).json({ message });
    }

    const project = await Project.create({
      name: parsed.data.name,
      key: parsed.data.key.toUpperCase(),
      description: parsed.data.description,
      workspace: req.params.workspaceId,
      createdBy: req.user.id,
    });
    return res.status(201).json(project);
  } catch (error) {
    console.error("CREATE_PROJECT_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function listProjects(req, res, next) {
  try {
    const workspaceId = new mongoose.Types.ObjectId(req.params.workspaceId);

    //joins projects with tasks and counts the number of tasks for each project
    const projects = await Project.aggregate([
      { $match: { workspace: workspaceId } },
      {
        $lookup: {
          from: "tasks",
          let: { projectId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$project", "$$projectId"] } } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ],
          as: "taskBreakdown",
        },
      },
      { $sort: { createdAt: -1 } },
    ]);
    return res.status(200).json(projects);
  } catch (error) {
    console.error("LIST_PROJECTS_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function updateProject(req, res, next) {
  try {
    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.projectId, workspace: req.params.workspaceId },
      { $set: parsed.data },
      { new: true },
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    return res.status(200).json(project);
  } catch (error) {
    console.error("UPDATE_PROJECT_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function deleteProject(req, res, next) {
  try {
    const deletedProject = await Project.findOneAndDelete({
      _id: req.params.projectId,
      workspace: req.params.workspaceId,
    });
    if (!deletedProject) {
      return res.status(404).json({ message: "Project not found" });
    }
    return res.status(200).json(deletedProject);
  } catch (error) {
    console.error("DELETE_PROJECT_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

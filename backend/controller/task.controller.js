import { z } from "zod";
import Task from "../models/task.model.js";
import Comment from "../models/comment.model.js";
import Project from "../models/project.model.js";
import {
  buildTasksBoardPipeline,
  buildTaskDetailPipeline,
} from "../aggregation/taskLookups.js";
import mongoose from "mongoose";

const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  description: z.string().optional().default(""),
  status: z.enum(["todo", "in-progress", "review", "done"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assignee: z.string().nullable().optional().default(null),
  tags: z.array(z.string()).optional().default([]),
  dueDate: z.string().datetime().nullable().optional().default(null),
});

const updateTaskSchema = createTaskSchema.partial();
// const patchTaskSchema = createTaskSchema.omit({ reporter: true }).partial();

const createCommentSchema = z.object({
  content: z.string().min(1, "Content is required").max(500),
});

export async function createTask(req, res) {
  try {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors });
    }

    const project = await Project.findOne({
      _id: req.params.projectId,
      workspace: req.params.workspaceId,
    }).select("_id");

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const created = await Task.create({
      ...parsed.data,
      project: project._id,
      workspace: req.params.workspaceId,
      reporter: req.user.id || req.user._id,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
    });

    const task = await Task.findById(created._id).populate(
      "assignee",
      "name email avatar",
    );

    res.status(201).json({ task });
  } catch (error) {
    console.error("Error creating task:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function listProjectTasks(req, res) {
  try {
    const { status, priority, assigneeId } = req.query;
    const pipeline = buildTasksBoardPipeline({
      workspaceId: req.params.workspaceId,
      projectId: req.params.projectId,
      status,
      priority,
      assigneeId,
    });

    const tasks = await Task.aggregate(pipeline);
    res.status(200).json({ tasks });
  } catch (error) {
    console.error("Error listing project tasks:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function getTaskDetail(req, res) {
  try {
    const { workspaceId, taskId } = req.params;
    // console.log("GET TASK DETAIL PARAMS:", { workspaceId, taskId });

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ error: "Invalid taskId" });
    }

    const [task] = await Task.aggregate(buildTaskDetailPipeline({ taskId }));
    if (!task || task.workspace.toString() !== workspaceId) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.status(200).json({ task });
  } catch (error) {
    console.error("Error getting task detail:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function updateTask(req, res) {
  try {
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors });
    }

    const patch = { ...parsed.data };
    if (patch.dueDate !== undefined) {
      patch.dueDate = patch.dueDate ? new Date(patch.dueDate) : null;
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.taskId,
        workspace: req.params.workspaceId,
      },
      { $set: patch },
      { new: true },
    ).populate("assignee", "name email avatar");
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.status(200).json({ task });
  } catch (error) {
    console.error("Error updating task:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function deleteTask(req, res) {
  try {
    const deleted = await Task.findOneAndDelete({
      _id: req.params.taskId,
      workspace: req.params.workspaceId,
    });
    if (!deleted) {
      return res.status(404).json({ error: "Task not found" });
    }
    await Comment.deleteMany({ task: deleted._id });
    res.status(200).json({ message: "Task and comments deleted" });
  } catch (error) {
    console.error("Error deleting task:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function addComment(req, res) {
  try {
    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors });
    }

    const task = await Task.findOne({
      _id: req.params.taskId,
      workspace: req.params.workspaceId,
    }).select("_id");

    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }

    const comment = await Comment.create({
      content: parsed.data.content,
      task: task._id,
      author: req.user._id || req.user.id,
    });
    await comment.populate("author", "username email avatar");
    res.status(201).json({ comment });
  } catch (error) {
    console.error("Error adding comment:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

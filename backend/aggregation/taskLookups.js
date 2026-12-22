import mongoose from "mongoose";

export function buildTasksBoardPipeline({
  workspaceId,
  projectId,
  status,
  priority,
  assigneeId,
}) {
  const match = {
    workspace: new mongoose.Types.ObjectId(workspaceId),
    project: new mongoose.Types.ObjectId(projectId),
  };

  if (status) {
    match.status = status;
  }

  if (priority) {
    match.priority = priority;
  }

  if (assigneeId) {
    match.assignee = new mongoose.Types.ObjectId(assigneeId);
  }

  return [
    {
      $match: match,
    },
    {
      $lookup: {
        from: "users",
        localField: "assignee",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1, email: 1, avatar: 1 } }],
        as: "assigneeDetails",
      },
    },
    {
      $unwind: { path: "$assigneeDetails", preserveNullAndEmptyArrays: true },
    },
    {
      $lookup: {
        from: "comments",
        let: { taskId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$task", "$$taskId"] } } },
          { $count: "count" },
        ],
        as: "commentStats",
      },
    },
    {
      $addFields: {
        assignee: { $ifNull: ["$assigneeDetails", null] },
        commentCount: { $ifNull: [{ $first: "$commentStats.count" }, 0] },
      },
    },
    { $project: { assigneeDetails: 0, commentStats: 0 } },
    { $sort: { updatedAt: -1 } },
  ];
}

export function buildTaskDetailPipeline({ taskId }) {
  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new Error("Invalid taskId");
  }
  return [
    { $match: { _id: new mongoose.Types.ObjectId(taskId) } },
    {
      $lookup: {
        from: "users",
        localField: "assignee",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1, email: 1, avatar: 1 } }],
        as: "assignee",
      },
    },
    { $unwind: { path: "$assignee", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "users",
        localField: "reporter",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1, email: 1, avatar: 1 } }],
        as: "reporter",
      },
    },
    { $unwind: { path: "$reporter", preserveNullAndEmptyArrays: true } },
    {
      // Nested $lookup: comments -> author in users
      $lookup: {
        from: "comments",
        let: { taskId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$task", "$$taskId"] } } },
          { $sort: { createdAt: -1 } },
          {
            $lookup: {
              from: "users",
              localField: "author",
              foreignField: "_id",
              pipeline: [{ $project: { name: 1, email: 1, avatar: 1 } }],
              as: "author",
            },
          },
          { $unwind: { path: "$author", preserveNullAndEmptyArrays: true } },
        ],
        as: "comments",
      },
    },
  ];
}

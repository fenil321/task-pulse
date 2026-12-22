import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import http from "../api/axios";
import {
  incrementCommentCount,
  updateTask,
  deleteTask,
} from "../redux/features/taskSlice";

const STATUS_OPTIONS = [
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "review", label: "Review" },
  { value: "done", label: "Done" },
];

const PRIORITY_OPTIONS = ["low", , "medium", "high", "urgent"];

export default function TaskModal({ workspaceId, taskId, onClose }) {
  const dispatch = useDispatch();
  const members = useSelector((state) => state.workspace?.members ?? []);

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
    assignee: "",
  });

  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  async function loadDetail(signalActiveRef) {
    setLoading(true);
    setError("");
    try {
      const { data } = await http.get(
        `/workspaces/${workspaceId}/tasks/${taskId}`,
      );
      if (signalActiveRef && !signalActiveRef.active) return;

      const detail = data.task ?? data;
      setTask(detail);
      setEditForm({
        title: detail.title || "",
        description: detail.description || "",
        priority: detail.priority || "medium",
        status: detail.status || "todo",
        assignee: detail.assignee?._id || detail.assignee || "",
      });
    } catch (err) {
      if (signalActiveRef && !signalActiveRef.active) return;
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to load task",
      );
    } finally {
      if (!signalActiveRef || signalActiveRef.active) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    if (!taskId || !workspaceId) return;
    const ref = { active: true };
    setIsEditing(false);
    loadDetail(ref);
    return () => {
      ref.active = false;
    };
  }, [workspaceId, taskId]);

  useEffect(() => {
    if (!taskId) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [taskId, onClose]);

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editForm.title.trim()) return;

    setSavingEdit(true);
    setError("");
    try {
      await dispatch(
        updateTask({
          workspaceId,
          taskId,
          payload: {
            title: editForm.title.trim(),
            description: editForm.description.trim(),
            priority: editForm.priority,
            status: editForm.status,
            assignee: editForm.assignee || null,
          },
        }),
      ).unwrap();

      await loadDetail();
      setIsEditing(false);
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to update task");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteTask() {
    if (!taskId || !workspaceId) return;
    setDeleting(true);
    setError("");
    try {
      await dispatch(deleteTask({ workspaceId, taskId })).unwrap();
      onClose?.();
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to delete task");
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim() || !taskId) return;

    setSubmittingComment(true);
    setError("");
    try {
      const { data } = await http.post(
        `/workspaces/${workspaceId}/tasks/${taskId}/comments`,
        { content: commentText.trim() },
      );
      const created = data.comment ?? data;
      setTask((prev) =>
        prev
          ? { ...prev, comments: [created, ...(prev.comments || [])] }
          : prev,
      );
      dispatch(incrementCommentCount(taskId));
      setCommentText("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to post comment",
      );
    } finally {
      setSubmittingComment(false);
    }
  }

  if (!taskId) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">
              {task?.status || "loading"} · {task?.priority || "medium"}
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900">
              {loading ? "Loading task..." : task?.title || "Task Details"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {task && !isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
            )}
            {task && (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteTask}
                className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              ✕
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {task && isEditing ? (
          <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Title
              </label>
              <input
                type="text"
                value={editForm.title}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, title: e.target.value }))
                }
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Description
              </label>
              <textarea
                rows={4}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, description: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, status: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Priority
                </label>
                <select
                  value={editForm.priority}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, priority: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm capitalize"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Assignee
                </label>
                <select
                  value={editForm.assignee}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, assignee: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => {
                    const id = m.userId ?? m._id;
                    return (
                      <option key={id} value={id}>
                        {m.name || m.email}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          task && (
            <div className="mt-4 space-y-6">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {task.description || "No description provided."}
              </p>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div>
                  <span className="block font-medium text-slate-400">
                    Assignee
                  </span>
                  <span className="mt-0.5 block font-semibold text-slate-800">
                    {task.assignee?.name || "Unassigned"}
                  </span>
                </div>
                <div>
                  <span className="block font-medium text-slate-400">
                    Reporter
                  </span>
                  <span className="mt-0.5 block font-semibold text-slate-800">
                    {task.reporter?.name ||
                      task.reporter?.username ||
                      "Unknown"}
                  </span>
                </div>
              </div>

              <div className="space-y-4 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Comments ({task.comments?.length || 0})
                </h3>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !commentText.trim()}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {submittingComment ? "Posting..." : "Post"}
                  </button>
                </form>

                <div className="space-y-2.5">
                  {(task.comments || []).length === 0 ? (
                    <p className="text-xs text-slate-400">No comments yet.</p>
                  ) : (
                    task.comments.map((c) => (
                      <div
                        key={c._id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            {c.author?.name || c.author?.username || "Member"}
                          </span>
                          <span className="text-slate-400">
                            {c.createdAt
                              ? new Date(c.createdAt).toLocaleString()
                              : ""}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700">
                          {c.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

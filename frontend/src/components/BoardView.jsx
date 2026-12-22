import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  createTask,
  fetchBoardTasks,
  moveTaskStatus,
  reorderTasks,
  setFilters,
} from "../redux/features/taskSlice";
import { fetchWorkspaceMembers } from "../redux/features/workspaceSlice";
import TaskModal from "./TaskModal";

const COLUMNS = [
  { key: "todo", label: "To Do", badge: "bg-slate-200 text-slate-800" },
  {
    key: "in-progress",
    label: "In Progress",
    badge: "bg-amber-100 text-amber-800",
  },
  { key: "review", label: "Review", badge: "bg-purple-100 text-purple-800" },
  { key: "done", label: "Done", badge: "bg-emerald-100 text-emerald-800" },
];

const PRIORITY_STYLES = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-orange-50 text-orange-700",
  urgent: "bg-red-50 text-red-700",
};

export default function BoardView({ onSelectTask }) {
  const { workspaceId, projectId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const {
    items: tasks,
    filters,
    loading,
    error,
  } = useSelector((state) => state.tasks);

  const EMPTY_MEMBERS = [];

  // const members = useSelector(
  //   (state) => state.workspaces?.current?.members ?? EMPTY_MEMBERS,
  // );
  const members = useSelector(
    (state) => state.workspace?.members ?? EMPTY_MEMBERS,
  );
  const [newTask, setNewTask] = useState({
    title: "",
    priority: "medium",
    assignee: "",
  });

  useEffect(() => {
    if (workspaceId && members.length === 0) {
      dispatch(fetchWorkspaceMembers(workspaceId));
    }
  }, [dispatch, workspaceId, members.length]);

  useEffect(() => {
    if (!workspaceId || !projectId) return;
    const activeFilters = {};
    if (filters.priority) activeFilters.priority = filters.priority;
    if (filters.assigneeId) activeFilters.assigneeId = filters.assigneeId;

    dispatch(
      fetchBoardTasks({ workspaceId, projectId, filters: activeFilters }),
    );
  }, [dispatch, workspaceId, projectId, filters.priority, filters.assigneeId]);

  const tasksByStatus = useMemo(() => {
    const grouped = { todo: [], "in-progress": [], review: [], done: [] };
    for (const task of tasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [tasks]);

  async function handleCreateTask(e) {
    e.preventDefault();
    if (!newTask.title.trim()) return;

    try {
      await dispatch(
        createTask({
          workspaceId,
          projectId,
          payload: {
            title: newTask.title.trim(),
            priority: newTask.priority,
            status: "todo",
            assignee: newTask.assignee || null,
          },
        }),
      ).unwrap();

      setNewTask({ title: "", priority: "medium", assignee: "" });
      dispatch(fetchBoardTasks({ workspaceId, projectId }));
    } catch {
      // Error is handled in taskSlice
    }
  }

  function handleStatusChange(taskId, nextStatus) {
    const currentTask = tasks.find((t) => t._id === taskId);
    if (!currentTask || currentTask.status === nextStatus) return;
    dispatch(moveTaskStatus({ workspaceId, taskId, status: nextStatus }));
  }

  function handleDragStart(e, taskId) {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", taskId);
  }

  function handleDragEnd() {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  }

  function gandleColumnDragOver(e, columnKey) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== columnKey) {
      setDragOverColumn(columnKey);
    }
  }

  function handleDropOnColumn(e, targetColumnKey) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    setDragOverColumn(null);
    setDraggedTaskId(null);

    if (!taskId) return;
    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    if (task.status !== targetColumnKey) {
      dispatch(
        moveTaskStatus({ workspaceId, taskId, status: targetColumnKey }),
      );
    }
  }

  function handleDropOnCard(e, targetColumnKey, targetTaskId) {
    e.preventDefault();
    e.stopPropagation();
    const sourceTaskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    setDragOverColumn(null);
    setDraggedTaskId(null);

    if (!sourceTaskId || sourceTaskId === targetTaskId) return;
    const sourceTask = tasks.find((t) => t._id === sourceTaskId);
    if (!sourceTask) return;

    if (sourceTask.status !== targetColumnKey) {
      dispatch(
        moveTaskStatus({
          workspaceId,
          taskId: sourceTaskId,
          status: targetColumnKey,
        }),
      );
    } else {
      dispatch(
        reorderTasks({
          status: targetColumnKey,
          sourceTaskId,
          targetTaskId,
        }),
      );
    }
  }

  const memberById = useMemo(() => {
    const map = new Map();
    for (const m of members) {
      const id = m.userId ?? m._id;
      if (id) map.set(String(id), m);
    }
    return map;
  }, [members]);

  function getAssigneeLabel(task) {
    const rawAssignee = task.assignee ?? task.assigneeId;
    if (!rawAssignee) return "Unassigned";

    if (typeof rawAssignee === "object") {
      if (rawAssignee.name) return rawAssignee.name;
      const id = rawAssignee._id ?? rawAssignee.userId;
      return (
        memberById.get(String(id))?.name || rawAssignee.email || "Unassigned"
      );
    }

    return memberById.get(String(rawAssignee))?.name || "Unassigned";
  }

  const errorMessage = typeof error === "string" ? error : error?.message;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            &larr; Workspaces
          </button>
          <h1 className="text-xl font-bold text-slate-900">Project Board</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.priority}
            onChange={(e) => dispatch(setFilters({ priority: e.target.value }))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>

          <select
            value={filters.assigneeId}
            onChange={(e) =>
              dispatch(setFilters({ assigneeId: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Assignees</option>
            {members.map((m) => {
              const id = m.userId ?? m._id;
              return (
                <option key={id} value={id}>
                  {m.name}
                </option>
              );
            })}
          </select>

          {(filters.priority || filters.assigneeId) && (
            <button
              type="button"
              onClick={() =>
                dispatch(setFilters({ priority: "", assigneeId: "" }))
              }
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <form
        onSubmit={handleCreateTask}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <input
          type="text"
          placeholder="New task title..."
          value={newTask.title}
          onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:col-span-2"
        />

        <div className="flex gap-2">
          <select
            value={newTask.priority}
            onChange={(e) =>
              setNewTask((p) => ({ ...p, priority: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>

          <select
            value={newTask.assignee}
            onChange={(e) =>
              setNewTask((p) => ({ ...p, assignee: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {members.map((m) => {
              const id = m.userId ?? m._id;
              return (
                <option key={id} value={id}>
                  {m.name}
                </option>
              );
            })}
          </select>
        </div>

        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          + Add Task
        </button>
      </form>

      {loading && tasks.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          Loading board...
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colTasks = tasksByStatus[col.key] || [];
            const isOver = dragOverColumn === col.key;

            return (
              <section
                key={col.key}
                onDragOver={(e) => handleColumnDragOver(e, col.key)}
                onDragLeave={() => {
                  if (dragOverColumn === col.key) setDragOverColumn(null);
                }}
                onDrop={(e) => handleDropOnColumn(e, col.key)}
                className={`flex min-h-[26rem] flex-col rounded-xl border p-3 transition ${
                  isOver
                    ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-200"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="text-sm font-semibold text-slate-800">
                    {col.label}
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${col.badge}`}
                  >
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colTasks.map((task) => {
                    const isDragging = draggedTaskId === task._id;
                    return (
                      <article
                        key={task._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task._id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleDropOnCard(e, col.key, task._id)}
                        onClick={() => {
                          setSelectedTaskId(task._id);
                          onSelectTask?.(task._id);
                        }}
                        className={`cursor-grab rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm transition active:cursor-grabbing hover:border-indigo-300 ${
                          isDragging ? "opacity-50 ring-2 ring-indigo-400" : ""
                        }`}
                      >
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                              PRIORITY_STYLES[task.priority] ||
                              PRIORITY_STYLES.medium
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span className="text-xs text-slate-400">
                            {task.commentCount || 0} comments
                          </span>
                        </div>

                        <h3 className="text-sm font-semibold text-slate-900">
                          {task.title}
                        </h3>

                        <div
                          className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5"
                          onClick={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <span className="truncate text-xs text-slate-500">
                            {task.assigneeDetails?.name ||
                              task.assignee?.name ||
                              "Unassigned"}
                          </span>

                          <select
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(task._id, e.target.value)
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                          >
                            {COLUMNS.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </article>
                    );
                  })}

                  {colTasks.length === 0 && (
                    <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <TaskModal
        workspaceId={workspaceId}
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
}

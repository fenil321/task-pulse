import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  deleteProject,
  deleteWorkspace,
  fetchProjects,
  fetchWorkspaces,
  leaveWorkspace,
  updateProject,
  updateWorkspace,
} from "../redux/features/workspaceSlice";

export default function WorkspaceSettingsModal({ workspace, isOpen, onClose }) {
  const dispatch = useDispatch();
  const projects = useSelector((state) => state.workspace?.projects ?? []);
  const members = useSelector((state) => state.workspace?.members ?? []);
  const currentUser = useSelector((state) => state.auth?.user);

  const [wsForm, setWsForm] = useState({ name: "", slug: "" });
  const [confirmDeleteWs, setConfirmDeleteWs] = useState("");
  const [savingWs, setSavingWs] = useState(false);
  const [busyProjectId, setBusyProjectId] = useState(null);
  const [projectDrafts, setProjectDrafts] = useState({});
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const currentUserId = currentUser?.id ?? currentUser?._id;
  const currentMember = members.find(
    (m) => String(m.userId ?? m._id) === String(currentUserId),
  );
  const role = currentMember?.role;
  const isOwner =
    Boolean(workspace?.owner) &&
    String(workspace.owner) === String(currentUserId);
  const canEdit = isOwner || role === "admin";

  useEffect(() => {
    if (!workspace || !isOpen) return;
    setWsForm({
      name: workspace.name || "",
      slug: workspace.slug || "",
    });
    setConfirmDeleteWs("");
    setFeedback("");
    setError("");

    const drafts = {};
    for (const proj of projects) {
      drafts[proj._id] = {
        name: proj.name || "",
        status: proj.status || "active",
      };
    }
    setProjectDrafts(drafts);
  }, [workspace, isOpen, projects]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !workspace) return null;

  async function handleSaveWorkspace(e) {
    e.preventDefault();
    if (!wsForm.name.trim()) return;
    setSavingWs(true);
    setError("");
    setFeedback("");
    try {
      await dispatch(
        updateWorkspace({
          workspaceId: workspace._id,
          payload: {
            name: wsForm.name.trim(),
            slug: wsForm.slug.trim().toLowerCase(),
          },
        }),
      ).unwrap();
      setFeedback("Workspace settings saved.");
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to update workspace.");
    } finally {
      setSavingWs(false);
    }
  }

  async function handleSaveProject(projectId) {
    const draft = projectDrafts[projectId];
    if (!draft?.name?.trim()) return;
    setBusyProjectId(projectId);
    setError("");
    setFeedback("");
    try {
      await dispatch(
        updateProject({
          workspaceId: workspace._id,
          projectId,
          payload: {
            name: draft.name.trim(),
            status: draft.status,
          },
        }),
      ).unwrap();
      await dispatch(fetchProjects(workspace._id));
      setFeedback("Project updated.");
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to update project.");
    } finally {
      setBusyProjectId(null);
    }
  }

  async function handleDeleteProject(projectId) {
    setBusyProjectId(projectId);
    setError("");
    setFeedback("");
    try {
      await dispatch(
        deleteProject({ workspaceId: workspace._id, projectId }),
      ).unwrap();
      setFeedback("Project deleted.");
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to delete project.");
    } finally {
      setBusyProjectId(null);
    }
  }

  async function handleDeleteWorkspace() {
    if (confirmDeleteWs !== workspace.name) return;
    setSavingWs(true);
    setError("");
    try {
      await dispatch(deleteWorkspace(workspace._id)).unwrap();
      await dispatch(fetchWorkspaces());
      onClose?.();
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to delete workspace.");
      setSavingWs(false);
    }
  }

  async function handleLeaveWorkspace() {
    setSavingWs(true);
    setError("");
    try {
      await dispatch(leaveWorkspace(workspace._id)).unwrap();
      await dispatch(fetchWorkspaces());
      onClose?.();
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to leave workspace.");
      setSavingWs(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Workspace Settings
            </h2>
            <p className="text-xs text-slate-500">
              {workspace.name} · Role: {isOwner ? "owner" : role || "member"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg px-2.5 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        {feedback && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {feedback}
          </div>
        )}

        {/* Workspace Details */}
        <form
          onSubmit={handleSaveWorkspace}
          className="mt-5 space-y-3 border-b border-slate-100 pb-5"
        >
          <h3 className="text-sm font-semibold text-slate-900">General</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Name
              </label>
              <input
                type="text"
                disabled={!canEdit || savingWs}
                value={wsForm.name}
                onChange={(e) =>
                  setWsForm((p) => ({ ...p, name: e.target.value }))
                }
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Slug
              </label>
              <input
                type="text"
                disabled={!canEdit || savingWs}
                value={wsForm.slug}
                onChange={(e) =>
                  setWsForm((p) => ({ ...p, slug: e.target.value }))
                }
                required
                pattern="^[a-z0-9\-]+$"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
              />
            </div>
          </div>
          {canEdit && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingWs}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingWs ? "Saving..." : "Save Workspace"}
              </button>
            </div>
          )}
        </form>

        {/* Project Settings */}
        <div className="mt-5 space-y-3 border-b border-slate-100 pb-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Projects ({projects.length})
          </h3>
          {projects.length === 0 ? (
            <p className="text-xs text-slate-400">
              No projects in this workspace.
            </p>
          ) : (
            <div className="space-y-2.5">
              {projects.map((proj) => {
                const draft = projectDrafts[proj._id] || {
                  name: proj.name,
                  status: proj.status || "active",
                };
                const isBusy = busyProjectId === proj._id;
                return (
                  <div
                    key={proj._id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center"
                  >
                    <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-700">
                      {proj.key}
                    </span>
                    <input
                      type="text"
                      disabled={!canEdit || isBusy}
                      value={draft.name}
                      onChange={(e) =>
                        setProjectDrafts((prev) => ({
                          ...prev,
                          [proj._id]: { ...draft, name: e.target.value },
                        }))
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm disabled:bg-slate-50"
                    />
                    <select
                      disabled={!canEdit || isBusy}
                      value={draft.status}
                      onChange={(e) =>
                        setProjectDrafts((prev) => ({
                          ...prev,
                          [proj._id]: { ...draft, status: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:bg-slate-50"
                    >
                      <option value="active">active</option>
                      <option value="archived">archived</option>
                    </select>
                    {canEdit && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveProject(proj._id)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteProject(proj._id)}
                          className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Danger Zone */}
        <div className="mt-5 space-y-3">
          <h3 className="text-sm font-semibold text-red-700">Danger Zone</h3>

          {!isOwner ? (
            <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm">
              <span className="text-amber-900">
                Leave this workspace and remove your access.
              </span>
              <button
                type="button"
                disabled={savingWs}
                onClick={handleLeaveWorkspace}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:opacity-50"
              >
                Leave Workspace
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-red-200 bg-red-50/60 p-3.5">
              <p className="text-xs text-red-800">
                Type <strong>{workspace.name}</strong> to permanently delete
                this workspace and its projects.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={confirmDeleteWs}
                  onChange={(e) => setConfirmDeleteWs(e.target.value)}
                  placeholder={workspace.name}
                  className="flex-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  disabled={savingWs || confirmDeleteWs !== workspace.name}
                  onClick={handleDeleteWorkspace}
                  className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Delete Workspace
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

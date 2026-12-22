import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  setActiveWorkspaceId,
  setActiveProjectId,
  clearWorkspaceError,
  fetchWorkspaces,
  createWorkspace,
  fetchProjects,
  createProject,
  fetchWorkspaceMembers,
} from "../redux/features/workspaceSlice";
import MemberManager from "../components/MemberManager";
import WorkspaceSettingsModal from "../components/WorkspaceSettingsModal";
import { Settings } from "lucide-react";

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function getStatusCount(breakdown = [], status) {
  const found = breakdown.find((item) => item.status === status);
  return found ? found.count : 0;
}

const WorkspacePage = ({ onOpenProject }) => {
  const dispatch = useDispatch();
  const {
    list: workspaces,
    activeWorkspaceId,
    projects,
    activeProjectId,
    members,
    loading,
    error,
  } = useSelector((state) => state.workspace);

  const [projForm, setProjForm] = useState({
    name: "",
    key: "",
    description: "",
  });

  const [wsForm, setWsForm] = useState({
    name: "",
    slug: "",
  });

  const [slugTouched, setSlugTouched] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchWorkspaces());
  }, [dispatch]);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    dispatch(fetchProjects(activeWorkspaceId));
    dispatch(fetchWorkspaceMembers(activeWorkspaceId));
  }, [dispatch, activeWorkspaceId]);

  function handleWsNameChange(e) {
    const name = e.target.value;
    setWsForm((prev) => ({
      name,
      slug: slugTouched ? prev.slug : slugify(name),
    }));
  }

  function handleWsSlugChange(e) {
    setSlugTouched(true);
    setWsForm((prev) => ({ ...prev, slug: slugify(e.target.value) }));
  }

  async function handleCreateWorkspace(e) {
    e.preventDefault();
    if (!wsForm.name.trim() || !wsForm.slug.trim()) return;
    try {
      await dispatch(
        createWorkspace({ name: wsForm.name.trim(), slug: wsForm.slug.trim() }),
      ).unwrap();
      setWsForm({ name: "", slug: "" });
      setSlugTouched(false);
    } catch (error) {
      console.error("Error creating workspace:", error);
    }
  }

  async function handleCreateProject(e) {
    e.preventDefault();
    if (!activeWorkspaceId || !projForm.name.trim() || !projForm.key.trim())
      return;
    try {
      await dispatch(
        createProject({
          workspaceId: activeWorkspaceId,
          payload: {
            name: projForm.name.trim(),
            key: projForm.key.trim().toUpperCase(),
            description: projForm.description.trim(),
          },
        }),
      ).unwrap();
      setProjForm({ name: "", key: "", description: "" });
    } catch (err) {
      console.error("Error creating project:", err);
    }
  }

  const activeWorkspace = workspaces.find((w) => w._id === activeWorkspaceId);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Workspaces &amp; Projects
          </h1>
          <p className="text-sm text-slate-500">
            Select a workspace to manage projects, team members, and task
            boards.
          </p>
        </div>

        {workspaces.length > 0 && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="workspace-select"
              className="text-sm font-medium text-slate-700"
            >
              Active Workspace:
            </label>
            <select
              id="workspace-select"
              value={activeWorkspaceId || ""}
              onChange={(e) => dispatch(setActiveWorkspaceId(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name} ({ws.slug})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Settings className="h-4 w-4" />
            </button>

            <WorkspaceSettingsModal
              workspace={activeWorkspace}
              isOpen={settingsOpen}
              onClose={() => setSettingsOpen(false)}
            />
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => dispatch(clearWorkspaceError())}
            className="font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Create Workspace Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Create Workspace
        </h2>
        <form
          onSubmit={handleCreateWorkspace}
          className="grid gap-4 sm:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
              Workspace Name
            </label>
            <input
              type="text"
              placeholder="Acme Engineering"
              value={wsForm.name}
              onChange={handleWsNameChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
              Slug
            </label>
            <input
              type="text"
              placeholder="acme-engineering"
              value={wsForm.slug}
              onChange={handleWsSlugChange}
              required
              pattern="^[a-z0-9\-]+$"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              + New Workspace
            </button>
          </div>
        </form>
      </section>

      {activeWorkspace && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Projects List + Create Project */}
          <section className="space-y-5 lg:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">
                New Project in {activeWorkspace.name}
              </h2>
              <form
                onSubmit={handleCreateProject}
                className="grid gap-3 sm:grid-cols-3"
              >
                <input
                  type="text"
                  placeholder="Project name (e.g. Web App)"
                  value={projForm.name}
                  onChange={(e) =>
                    setProjForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Key (e.g. WEB)"
                  value={projForm.key}
                  onChange={(e) =>
                    setProjForm((p) => ({
                      ...p,
                      key: e.target.value.toUpperCase(),
                    }))
                  }
                  required
                  maxLength={10}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
                >
                  + Create Project
                </button>
              </form>
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Projects ({projects.length})
              </h2>

              {loading && projects.length === 0 ? (
                <p className="text-sm text-slate-500">Loading projects...</p>
              ) : projects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                  No projects in this workspace yet. Create one above.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {projects.map((proj) => {
                    const isSelected = proj._id === activeProjectId;
                    const todo = getStatusCount(proj.taskBreakdown, "todo");
                    const inProg = getStatusCount(
                      proj.taskBreakdown,
                      "in-progress",
                    );
                    const review = getStatusCount(proj.taskBreakdown, "review");
                    const done = getStatusCount(proj.taskBreakdown, "done");

                    return (
                      <div
                        key={proj._id}
                        onClick={() => {
                          dispatch(setActiveProjectId(proj._id));
                          onOpenProject?.({
                            workspaceId: activeWorkspace._id,
                            projectId: proj._id,
                          });
                        }}
                        className={`cursor-pointer rounded-xl border p-4 transition ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                              {proj.key}
                            </span>
                            <h3 className="mt-1 text-base font-semibold text-slate-900">
                              {proj.name}
                            </h3>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            {proj.status}
                          </span>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                          <span className="rounded bg-slate-100 px-2 py-1">
                            Todo: {todo}
                          </span>
                          <span className="rounded bg-amber-50 px-2 py-1 text-amber-800">
                            In Progress: {inProg}
                          </span>
                          <span className="rounded bg-purple-50 px-2 py-1 text-purple-800">
                            Review: {review}
                          </span>
                          <span className="rounded bg-emerald-50 px-2 py-1 text-emerald-800">
                            Done: {done}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Workspace Members Sidebar */}
          <MemberManager workspace={activeWorkspace} />
        </div>
      )}
    </div>
  );
};

export default WorkspacePage;

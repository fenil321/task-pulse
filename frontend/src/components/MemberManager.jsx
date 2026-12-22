import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchWorkspaceMembers,
  inviteWorkspaceMember,
  removeWorkspaceMember,
  updateWorkspaceMemberRole,
} from "../redux/features/workspaceSlice";

const ROLES = ["admin", "member", "viewer"];

export default function MemberManager({ workspace }) {
  const workspaceId = workspace?._id;
  const dispatch = useDispatch();

  const members = useSelector((state) => state.workspace?.members ?? []);
  const currentUser = useSelector((state) => state.auth?.user);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [busyId, setBusyId] = useState(null);
  const [inviting, setInviting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const safeMembers = Array.isArray(members) ? members : [];
  const currentUserId = currentUser?.id ?? currentUser?._id;

  const currentMember = safeMembers.find(
    (m) => String(m.userId ?? m._id) === String(currentUserId),
  );
  const isOwner =
    Boolean(workspace?.owner) &&
    String(workspace.owner) === String(currentUserId);
  const canManage = isOwner || currentMember?.role === "admin";

  async function handleInvite(e) {
    e.preventDefault();
    setFeedback("");
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!workspaceId) {
      setError("Workspace is not loaded yet.");
      return;
    }
    if (!normalizedEmail) {
      setError("Email is required.");
      return;
    }

    setInviting(true);

    try {
      await dispatch(
        inviteWorkspaceMember({
          workspaceId,
          email: normalizedEmail,
          role,
        }),
      ).unwrap();

      setEmail("");
      setRole("member");
      setFeedback("Member added to workspace.");
      await dispatch(fetchWorkspaceMembers(workspaceId));
    } catch (err) {
      setError(typeof err === "string" ? err : "Could not invite member.");
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(memberId, nextRole) {
    setBusyId(memberId);
    setFeedback("");
    setError("");
    try {
      await dispatch(
        updateWorkspaceMemberRole({ workspaceId, memberId, role: nextRole }),
      ).unwrap();
      setFeedback("Role updated.");
    } catch (err) {
      setError(typeof err === "string" ? err : "Could not update role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(memberId) {
    setBusyId(memberId);
    setFeedback("");
    setError("");
    try {
      await dispatch(removeWorkspaceMember({ workspaceId, memberId })).unwrap();
      setFeedback("Member removed.");
    } catch (err) {
      setError(typeof err === "string" ? err : "Could not remove member.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          Members ({safeMembers.length})
        </h2>
        {(isOwner || currentMember?.role) && (
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium capitalize text-indigo-700">
            {isOwner ? "owner" : currentMember.role}
          </span>
        )}
      </div>

      {canManage && (
        <form
          onSubmit={handleInvite}
          className="mb-4 space-y-2 border-b border-slate-100 pb-4"
        >
          <input
            type="email"
            placeholder="teammate@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex gap-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={inviting || !workspaceId}
              className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {inviting ? "Adding..." : "+ Add Member"}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
      {feedback && (
        <p className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {feedback}
        </p>
      )}

      <ul className="divide-y divide-slate-100">
        {safeMembers.map((member, index) => {
          const memberId = member.userId ?? member._id;
          const isMemberOwner =
            Boolean(workspace?.owner) &&
            String(workspace.owner) === String(memberId);
          const isSelf = String(memberId) === String(currentUserId);
          const isBusy = busyId === memberId;
          const rowKey = memberId ?? member.email ?? `member-${index}`;

          return (
            <li
              key={rowKey}
              className="flex items-center justify-between gap-2 py-2.5 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">
                  {member.name || member.username || "Member"}
                  {isSelf ? " (you)" : ""}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {member.email}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {canManage && !isMemberOwner ? (
                  <select
                    value={member.role}
                    disabled={isBusy}
                    onChange={(e) => handleRoleChange(memberId, e.target.value)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs capitalize text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                    {isMemberOwner ? "owner" : member.role}
                  </span>
                )}

                {canManage && !isMemberOwner && !isSelf && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRemove(memberId)}
                    className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

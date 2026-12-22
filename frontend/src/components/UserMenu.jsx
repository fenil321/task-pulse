import React, { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  User,
  Mail,
  Shield,
  Calendar,
  Fingerprint,
  X,
  RefreshCw,
} from "lucide-react";
import { profileUser } from "../redux/features/authSlice.js";

const HIDDEN_KEYS = new Set([
  "_id",
  "id",
  "name",
  "username",
  "email",
  "role",
  "avatar",
  "createdAt",
  "updatedAt",
]);

const UserMenu = () => {
  const { user, status, error } = useSelector((state) => state.auth ?? {});
  const dispatch = useDispatch();

  const [open, setOpen] = useState(false);
  const [fetchedOnce, setFetchedOnce] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const containerRef = useRef(null);

  const isLoading = status === "loading";
  const errorMessage = typeof error === "string" ? error : error?.message;
  const userId = user?._id || user?.id;

  useEffect(() => {
    if (!open) return;

    if (!fetchedOnce) {
      setFetchedOnce(true);
      dispatch(profileUser());
    }

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, fetchedOnce, dispatch]);

  if (!user) return null;

  const displayName = user.name || user.username || "User";
  const extraEntries = Object.entries(user).filter(
    ([key, value]) =>
      !HIDDEN_KEYS.has(key) &&
      value !== null &&
      value !== undefined &&
      value !== "" &&
      typeof value !== "object",
  );

  async function handleCopyId() {
    if (!userId) return;
    try {
      await navigator.clipboard.writeText(String(userId));
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    } catch {
      setCopiedId(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open user info"
        aria-expanded={open}
        title={displayName}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
      >
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={displayName}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <User className="h-4 w-4" />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="User information"
          className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex min-w-0 items-center gap-3">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                  <User className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {displayName}
                </p>
                {user.username && (
                  <p className="truncate text-xs text-slate-500">
                    @{user.username}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => dispatch(profileUser())}
                disabled={isLoading}
                aria-label="Refresh profile"
                title="Refresh profile"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
                />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close user info"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {errorMessage && (
            <p className="mt-3 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
              {errorMessage}
            </p>
          )}

          <dl className="mt-3 space-y-2 text-xs text-slate-600">
            {user.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{user.email}</span>
              </div>
            )}
            {user.role && (
              <div className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="capitalize">{user.role}</span>
              </div>
            )}
            {user.createdAt && (
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
            )}
            {userId && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Fingerprint className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate font-mono text-[11px] text-slate-500">
                    {userId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50"
                >
                  {copiedId ? "Copied" : "Copy"}
                </button>
              </div>
            )}

            {extraEntries.map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-2 border-t border-slate-50 pt-1.5"
              >
                <dt className="capitalize text-slate-400">
                  {key.replace(/([A-Z])/g, " $1")}
                </dt>
                <dd className="truncate font-medium text-slate-700">
                  {String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
};

export default UserMenu;

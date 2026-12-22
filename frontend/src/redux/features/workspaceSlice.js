import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import http from "../../api/axios";

function extractArray(data, key) {
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data)) return data;
  return [];
}

export const fetchWorkspaces = createAsyncThunk(
  "workspaces/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await http.get("/workspaces");
      return extractArray(data, "workspaces");
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to load workspaces",
      );
    }
  },
);

export const createWorkspace = createAsyncThunk(
  "workspaces/create",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await http.post("/workspaces", payload);
      return data.workspace ?? data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to create workspace",
      );
    }
  },
);

export const fetchProjects = createAsyncThunk(
  "workspaces/fetchProjects",
  async (workspaceId, { rejectWithValue }) => {
    try {
      const { data } = await http.get(`/workspaces/${workspaceId}/projects`);
      return extractArray(data, "projects");
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || "Failed to load projects",
      );
    }
  },
);

export const createProject = createAsyncThunk(
  "workspaces/createProject",
  async ({ workspaceId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await http.post(
        `/workspaces/${workspaceId}/projects`,
        payload,
      );
      return data.project ?? data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to create project",
      );
    }
  },
);

export const fetchWorkspaceMembers = createAsyncThunk(
  "workspaces/fetchMembers",
  async (workspaceId, { rejectWithValue }) => {
    try {
      const { data } = await http.get(`/workspaces/${workspaceId}/members`);
      return extractArray(data, "member");
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || "Failed to load members",
      );
    }
  },
);

export const inviteWorkspaceMember = createAsyncThunk(
  "workspaces/inviteMember",
  async ({ workspaceId, email, role = "member" }, { rejectWithValue }) => {
    try {
      const { data } = await http.post(`/workspaces/${workspaceId}/members`, {
        email,
        role,
      });
      if (Array.isArray(data?.member)) return data.member;
      if (Array.isArray(data?.members)) return data.members;
      return [];
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || "Failed to invite member",
      );
    }
  },
);

export const updateWorkspaceMemberRole = createAsyncThunk(
  "workspaces/updateMemberRole",
  async ({ workspaceId, memberId, role }, { rejectWithValue }) => {
    try {
      const { data } = await http.put(
        `/workspaces/${workspaceId}/members/${memberId}`,
        { role },
      );
      return { memberId, role: data.member?.role ?? role };
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to update member role",
      );
    }
  },
);

export const removeWorkspaceMember = createAsyncThunk(
  "workspaces/removeMember",
  async ({ workspaceId, memberId }, { rejectWithValue }) => {
    try {
      await http.delete(`/workspaces/${workspaceId}/members/${memberId}`);
      return memberId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || "Failed to remove member",
      );
    }
  },
);

export const updateWorkspace = createAsyncThunk(
  "workspaces/update",
  async ({ workspaceId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await http.patch(`/workspaces/${workspaceId}`, payload);
      return data.workspace ?? data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to update workspace",
      );
    }
  },
);

export const deleteWorkspace = createAsyncThunk(
  "workspaces/delete",
  async (workspaceId, { rejectWithValue }) => {
    try {
      await http.delete(`/workspaces/${workspaceId}`);
      return workspaceId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete workspace",
      );
    }
  },
);

export const leaveWorkspace = createAsyncThunk(
  "workspaces/leave",
  async (workspaceId, { rejectWithValue }) => {
    try {
      await http.post(`/workspaces/${workspaceId}/leave`);
      return workspaceId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to leave workspace",
      );
    }
  },
);

export const updateProject = createAsyncThunk(
  "workspaces/updateProject",
  async ({ workspaceId, projectId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await http.patch(
        `/workspaces/${workspaceId}/projects/${projectId}`,
        payload,
      );
      return data.project ?? data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to update project",
      );
    }
  },
);

export const deleteProject = createAsyncThunk(
  "workspaces/deleteProject",
  async ({ workspaceId, projectId }, { rejectWithValue }) => {
    try {
      await http.delete(`/workspaces/${workspaceId}/projects/${projectId}`);
      return projectId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete project",
      );
    }
  },
);

const workspaceSlice = createSlice({
  name: "workspaces",
  initialState: {
    list: [],
    activeWorkspaceId: null,
    projects: [],
    activeProjectId: null,
    members: [],
    loading: false,
    error: null,
  },
  reducers: {
    setActiveWorkspaceId(state, action) {
      state.activeWorkspaceId = action.payload;
      state.projects = [];
      state.activeProjectId = null;
      state.members = [];
    },
    setActiveProjectId(state, action) {
      state.activeProjectId = action.payload;
    },
    clearWorkspaceError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkspaces.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWorkspaces.fulfilled, (state, action) => {
        state.loading = false;
        const list = Array.isArray(action.payload) ? action.payload : [];
        state.list = list;
        if (!state.activeWorkspaceId && list.length > 0) {
          state.activeWorkspaceId = list[0]._id;
        }
      })
      .addCase(fetchWorkspaces.rejected, (state, action) => {
        state.loading = false;
        state.list = [];
        state.error = action.payload;
      })
      .addCase(createWorkspace.fulfilled, (state, action) => {
        if (!Array.isArray(state.list)) state.list = [];
        if (action.payload) {
          state.list.unshift(action.payload);
          state.activeWorkspaceId = action.payload._id;
          state.projects = [];
          state.activeProjectId = null;
        }
      })
      .addCase(createWorkspace.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        const projects = Array.isArray(action.payload) ? action.payload : [];
        state.projects = projects;
        if (!state.activeProjectId && projects.length > 0) {
          state.activeProjectId = projects[0]._id;
        }
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.projects = [];
        state.error = action.payload;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        if (!Array.isArray(state.projects)) state.projects = [];
        if (action.payload) {
          state.projects.unshift({ ...action.payload, taskBreakdown: [] });
          state.activeProjectId = action.payload._id;
        }
      })
      .addCase(createProject.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(fetchWorkspaceMembers.fulfilled, (state, action) => {
        state.members = Array.isArray(action.payload) ? action.payload : [];
        state.error = null;
      })
      .addCase(fetchWorkspaceMembers.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(inviteWorkspaceMember.fulfilled, (state, action) => {
        if (!Array.isArray(state.members)) state.members = [];
        if (action.payload) state.members.push(action.payload);
      })
      .addCase(inviteWorkspaceMember.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(updateWorkspaceMemberRole.fulfilled, (state, action) => {
        const target = state.members.find(
          (m) => (m.userId ?? m._id) === action.payload.memberId,
        );
        if (target) target.role = action.payload.role;
      })
      .addCase(updateWorkspaceMemberRole.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(removeWorkspaceMember.fulfilled, (state, action) => {
        state.members = state.members.filter(
          (m) => (m.userId ?? m._id) !== action.payload,
        );
      })
      .addCase(removeWorkspaceMember.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(updateWorkspace.fulfilled, (state, action) => {
        const updated = action.payload;
        if (!updated?._id) return;
        const idx = state.list.findIndex((w) => w._id === updated._id);
        if (idx >= 0) {
          state.list[idx] = { ...state.list[idx], ...updated };
        }
      })
      .addCase(updateWorkspace.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteWorkspace.fulfilled, (state, action) => {
        const deletedId = action.payload;
        state.list = state.list.filter((w) => w._id !== deletedId);
        if (state.activeWorkspaceId === deletedId) {
          state.activeWorkspaceId = state.list[0]?._id ?? null;
          state.projects = [];
          state.activeProjectId = null;
          state.members = [];
        }
      })
      .addCase(deleteWorkspace.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(leaveWorkspace.fulfilled, (state, action) => {
        const leftId = action.payload;
        state.list = state.list.filter((w) => w._id !== leftId);
        if (state.activeWorkspaceId === leftId) {
          state.activeWorkspaceId = state.list[0]?._id ?? null;
          state.projects = [];
          state.activeProjectId = null;
          state.members = [];
        }
      })
      .addCase(leaveWorkspace.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(updateProject.fulfilled, (state, action) => {
        const updated = action.payload;
        if (!updated?._id) return;
        const idx = state.projects.findIndex((p) => p._id === updated._id);
        if (idx >= 0) {
          state.projects[idx] = { ...state.projects[idx], ...updated };
        }
      })
      .addCase(updateProject.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        const deletedId = action.payload;
        state.projects = state.projects.filter((p) => p._id !== deletedId);
        if (state.activeProjectId === deletedId) {
          state.activeProjectId = state.projects[0]?._id ?? null;
        }
      })
      .addCase(deleteProject.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { setActiveWorkspaceId, setActiveProjectId, clearWorkspaceError } =
  workspaceSlice.actions;

export default workspaceSlice.reducer;

import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import http from "../../api/axios";

export const fetchBoardTasks = createAsyncThunk(
  "tasks/fetchBoardTasks",
  async ({ workspaceId, projectId, filters = {} }, { rejectWithValue }) => {
    try {
      const { data } = await http.get(
        `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
        { params: filters },
      );
      return data.tasks;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "fetch tasks failed",
      );
    }
  },
);

export const createTask = createAsyncThunk(
  "tasks/createTask",
  async ({ workspaceId, projectId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await http.post(
        `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
        payload,
      );
      return data.task;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "create task failed",
      );
    }
  },
);

export const moveTaskStatus = createAsyncThunk(
  "tasks/moveTaskStatus",
  async ({ workspaceId, taskId, status }, { rejectWithValue }) => {
    try {
      const { data } = await http.patch(
        `/workspaces/${workspaceId}/tasks/${taskId}`,
        { status },
      );
      return data.task;
    } catch (error) {
      return rejectWithValue({
        taskId,
        message:
          error.response?.data?.message ||
          error.message ||
          "move task status failed",
      });
    }
  },
);

export const updateTask = createAsyncThunk(
  "tasks/updateTask",
  async ({ workspaceId, taskId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await http.patch(
        `/workspaces/${workspaceId}/tasks/${taskId}`,
        payload,
      );
      return data.task;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "update task failed",
      );
    }
  },
);

export const deleteTask = createAsyncThunk(
  "tasks/deleteTask",
  async ({ workspaceId, taskId }, { rejectWithValue }) => {
    try {
      const { data } = await http.delete(
        `/workspaces/${workspaceId}/tasks/${taskId}`,
      );
      return taskId;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "delete task failed",
      );
    }
  },
);

const taskSlice = createSlice({
  name: "tasks",
  initialState: {
    items: [],
    filters: { status: "", priority: "", assigneeId: "" },
    loading: false,
    error: null,
  },
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    incrementCommentCount(state, action) {
      const taskId = action.payload;
      const target = state.items.find((t) => t._id === taskId);
      if (target) {
        target.commentCount = (target.commentCount || 0) + 1;
      }
    },
    reorderTasks(state, action) {
      const { status, sourceTaskId, targetTaskId } = action.payload;
      if (!sourceTaskId || !targetTaskId || sourceTaskId === targetTaskId)
        return;

      const columnTasks = state.items.filter((t) => t.status === status);
      const fromIdx = columnTasks.findIndex((t) => t._id === sourceTaskId);
      const toIdx = columnTasks.findIndex((t) => t._id === targetTaskId);
      if (fromIdx === -1 || toIdx === -1) return;

      const [moved] = columnTasks.splice(fromIdx, 1);
      columnTasks.splice(toIdx, 0, moved);

      const otherTasks = state.items.filter((t) => t.status !== status);
      state.items = [...otherTasks, ...columnTasks];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBoardTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBoardTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchBoardTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.items.unshift({
          ...action.payload,
          assignee: null,
          commentCount: 0,
        });
      })
      .addCase(createTask.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(moveTaskStatus.pending, (state, action) => {
        const { taskId, status } = action.meta.arg;
        const target = state.items.find((t) => t._id === taskId);
        if (target) {
          target._prevStatus = target.status;
          target.status = status;
        }
      })
      .addCase(moveTaskStatus.fulfilled, (state, action) => {
        if (!action.payload?._id) return;
        const idx = state.items.findIndex((t) => t._id === action.payload._id);
        if (idx >= 0) {
          state.items[idx] = {
            ...state.items[idx],
            ...action.payload,
            _prevStatus: undefined,
          };
        }
      })
      .addCase(moveTaskStatus.rejected, (state, action) => {
        const taskId = action.payload?.taskId ?? action.meta.arg.taskId;
        const target = state.items.find((t) => t._id === taskId);
        if (target && target._prevStatus) {
          target.status = target._prevStatus;
          target._prevStatus = undefined;
        }
        state.error = action.payload?.message || "Could not move task";
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        const updated = action.payload;
        if (updated && updated._id) {
          const idx = state.items.findIndex((t) => t._id === updated._id);
          if (idx >= 0) {
            state.items[idx] = {
              ...state.items[idx],
              ...updated,
            };
          }
        }
      })
      .addCase(updateTask.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t._id !== action.payload);
      })
      .addCase(deleteTask.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { setFilters, incrementCommentCount, reorderTasks } =
  taskSlice.actions;
export default taskSlice.reducer;

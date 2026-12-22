import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import http from "../../api/axios";

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (userData, { rejectWithValue }) => {
    try {
      const { data } = await http.post("/auth/register", userData);
      return data;
    } catch (error) {
      return rejectWithValue(error.response.data || "registration failed");
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await http.post("/auth/login", credentials);
      if (data?.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }
      return data;
    } catch (error) {
      return rejectWithValue(error.response.data || "login failed");
    }
  },
);

export const profileUser = createAsyncThunk(
  "auth/profileUser",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await http.get("/auth/profile");
      // console.log("Profile fetched:", data);
      return data.user;
    } catch (error) {
      return rejectWithValue(error.response.data || "profile fetch failed");
    }
  },
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { dispatch }) => {
    try {
      await http.post("/auth/logout");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      dispatch(clearAuth());
    }
  },
);
const savedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
})();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: savedUser,
    accessToken: null,
    status: "idle",
    isHydrating: true,
    error: null,
  },
  reducers: {
    setAccessToken(state, action) {
      state.accessToken = action.payload;
    },
    setHydrating(state, action) {
      state.isHydrating = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.accessToken = null;
      state.status = "idle";
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loginUser.pending, (state) => {
      state.status = "loading";
      state.error = null;
    });
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.status = "succeeded";
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
    });
    builder
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(profileUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(profileUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
        state.isHydrating = false;
      })
      .addCase(profileUser.rejected, (state, action) => {
        state.status = "failed";
        state.isHydrating = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      });
  },
});

export const { setAccessToken, clearAuth, clearAuthError, setHydrating } =
  authSlice.actions;
export default authSlice.reducer;

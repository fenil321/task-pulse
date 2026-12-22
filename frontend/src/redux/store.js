import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./features/authSlice";
import taskSlice from "./features/taskSlice";
import { bindAuthHandlers } from "../api/axios";
import workspaceReducer from "./features/workspaceSlice";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    tasks: taskSlice,
    workspace: workspaceReducer,
  },
});

bindAuthHandlers({
  getToken: () => store.getState().auth.accessToken,
  setToken: (token) => store.dispatch(setAccessToken(token)),
  logout: () => store.dispatch(clearAuth()),
});

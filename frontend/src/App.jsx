// import { useEffect, useState } from "react";
// import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
// import { useDispatch, useSelector } from "react-redux";
// import WorkspacePage from "./pages/WorkspacePage";
// import http from "./api/axios";
// import {
//   clearAuth,
//   profileUser,
//   setAccessToken,
//   setHydrating,
// } from "./redux/features/authSlice.js";
// import LoginPage from "./pages/LoginPage";
// import RegisterPage from "./pages/RegisterPage";
// import ProtectedRoute from "./components/ProtectedRoute";
// import Navbar from "./components/Navbar";
// import BoardView from "./components/BoardView";

// function DashboardHome() {
//   const user = useSelector((state) => state.auth.user);
//   return (
//     <main style={{ padding: "1.5rem" }}>
//       <h1>Workspaces</h1>
//       <p>
//         Signed in as {user?.name} ({user?.email})
//       </p>
//     </main>
//   );
// }

// export default function App() {
//   const dispatch = useDispatch();
//   const [booting, setBooting] = useState(false);

//   useEffect(() => {
//     let active = true;

//     async function hydrateSession() {
//       const hasSavedUser = Boolean(localStorage.getItem("user"));
//       if (!hasSavedUser) {
//         dispatch(clearAuth());
//         if (active) dispatch(setHydrating(false));
//         return;
//       }

//       try {
//         const { data } = await http.post("/auth/refresh");
//         if (!active) return;
//         const token = data.accessToken ?? data.access_token;
//         dispatch(setAccessToken(token));
//         await dispatch(profileUser()).unwrap();
//       } catch {
//         if (!active) return;
//         localStorage.removeItem("user");
//         dispatch(clearAuth());
//       } finally {
//         if (active) dispatch(setHydrating(false));
//       }
//     }

//     hydrateSession();
//     return () => {
//       active = false;
//     };
//   }, [dispatch]);

//   if (booting) {
//     return <div style={{ padding: "2rem" }}>Restoring session...</div>;
//   }

//   return (
//     <BrowserRouter>
//       <Navbar />
//       <Routes>
//         <Route path="/login" element={<LoginPage />} />
//         <Route path="/register" element={<RegisterPage />} />
//         <Route
//           path="/"
//           element={
//             <ProtectedRoute>
//               <DashboardHome />
//             </ProtectedRoute>
//           }
//         />
//         <Route path="*" element={<Navigate to="/" replace />} />
//         <Route
//           path="/"
//           element={
//             <ProtectedRoute>
//               <WorkspacePage />
//             </ProtectedRoute>
//           }
//         />
//         <Route
//           path="/workspaces/:workspaceId/projects/:projectId"
//           element={
//             <ProtectedRoute>
//               <BoardView />
//             </ProtectedRoute>
//           }
//         />
//       </Routes>
//     </BrowserRouter>
//   );
// }
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { useDispatch } from "react-redux";
import http from "./api/axios";
import {
  clearAuth,
  profileUser,
  setAccessToken,
  setHydrating,
} from "./redux/features/authSlice.js";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import WorkspacePage from "./pages/WorkspacePage";
import BoardView from "./components/BoardView";

let refreshPromise = null;

function WorkspaceHomeRoute() {
  const navigate = useNavigate();
  return (
    <WorkspacePage
      onOpenProject={({ workspaceId, projectId }) =>
        navigate(`/workspaces/${workspaceId}/projects/${projectId}`)
      }
    />
  );
}

export default function App() {
  const dispatch = useDispatch();
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const hasSavedUser = Boolean(localStorage.getItem("user"));
      if (!hasSavedUser) {
        dispatch(clearAuth());
        if (active) {
          dispatch(setHydrating(false));
          setBooting(false);
        }
        return;
      }

      try {
        if (!refreshPromise) {
          refreshPromise = http
            .post("/auth/refresh", null, { _skipAuthRefresh: true })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const { data } = await refreshPromise;
        if (!active) return;

        const token = data.accessToken ?? data.access_token;
        if (!token) {
          throw new Error("Missing access token from refresh response");
        }

        dispatch(setAccessToken(token));
        await dispatch(profileUser()).unwrap();
      } catch {
        if (!active) return;
        localStorage.removeItem("user");
        localStorage.removeItem("accessToken");
        dispatch(clearAuth());
      } finally {
        if (active) {
          dispatch(setHydrating(false));
          setBooting(false);
        }
      }
    }

    hydrateSession();
    return () => {
      active = false;
    };
  }, [dispatch]);

  if (booting) {
    return (
      <div className="p-8 text-sm text-slate-600">Restoring session...</div>
    );
  }

  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <WorkspaceHomeRoute />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workspaces/:workspaceId/projects/:projectId"
          element={
            <ProtectedRoute>
              <BoardView />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "../redux/features/authSlice.js";
import UserMenu from "./UserMenu.jsx";
import { LogOut } from "lucide-react";

export default function Navbar() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  function handleLogout() {
    dispatch(logoutUser());
  }

  return (
    <header className="flex justify-between items-center p-5 bg-gray-100 shadow-md">
      <Link to="/" className="text-xl font-bold text-slate-900 no-underline">
        TaskPulse
      </Link>

      {user ? (
        <div className="flex gap-4 items-center">
          {/* <span>{user.name}</span> */}
          <UserMenu />
          <button
            type="button"
            onClick={handleLogout}
            className="bg-red-500 text-white py-1 px-3 rounded hover:bg-red-600"
          >
            Logout <LogOut className="inline-block ml-1 h-4 w-4" />
          </button>
        </div>
      ) : (
        <nav className="flex gap-4">
          <Link
            to="/login"
            className="text-gray-900 hover:text-gray-700 hover:underline"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="text-gray-900 hover:text-gray-700 hover:underline"
          >
            Register
          </Link>
        </nav>
      )}
    </header>
  );
}

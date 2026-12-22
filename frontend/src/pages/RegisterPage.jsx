import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { registerUser, clearAuthError } from "../redux/features/authSlice.js";
import { Link, useNavigate } from "react-router-dom";
import React from "react";

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, status, error } = useSelector((state) => state.auth);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [clientError, setClientError] = useState("");

  useEffect(() => {
    if (user) {
      navigate("/", { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  function handleChange(e) {
    const { name, value } = e.target;
    setClientError("");
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.password.length < 8) {
      setClientError("Password must be at least 8 characters.");
      return;
    }

    try {
      await dispatch(registerUser(form)).unwrap();
      navigate("/", { replace: true });
    } catch {
      // Error message is already stored in auth.error
    }
  }

  const displayError = clientError || error;

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded shadow">
      <div className="mb-6 text-center">
        <h1 className="text-xl font-bold text-slate-900 ">
          Create TaskPulse Account
        </h1>
      </div>

      {displayError && <p className="text-red-500">{displayError}</p>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          Name
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            minLength={2}
            autoComplete="name"
            className="border rounded px-2 py-1"
          />
        </label>

        <label className="flex flex-col gap-1">
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
            className="border rounded px-2 py-1"
          />
        </label>

        <label className="flex flex-col gap-1">
          Password (min 8 chars)
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            minLength={8}
            autoComplete="new-password"
            className="border rounded px-2 py-1"
          />
        </label>

        <button
          className="bg-indigo-500 text-white py-2 px-4 rounded hover:bg-indigo-600"
          type="submit"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Creating account..." : "Register"}
        </button>
      </form>

      <p className="mt-4 text-center">
        Already have an account?{" "}
        <Link className="text-indigo-500 hover:underline" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;

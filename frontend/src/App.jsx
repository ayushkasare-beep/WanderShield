import React, { useState, useEffect, useLayoutEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';

import Login from './components/Login';
import Register from './components/Register';
import Home from './components/Home';
import TrekDetails from './components/TrekDetails';
import AdminPanel from "./components/AdminPanel";
import Profile from "./components/Profile";
import BookTrek from "./components/BookTrek";
import { clearAdminSession, hasAdminSecret } from "./adminSession";
import './App.css';

const USER_SESSION_KEY = "wandershield_user";

/* ✅ User-only Route — admins never use normal user pages (reload / BFCache safe) */
const UserRoute = ({ user, children }) => {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role === "admin") {
    return <Navigate to={hasAdminSecret() ? "/admin" : "/login"} replace />;
  }
  return children;
};

/**
 * Redirects if session says admin but URL is a user route (fixes back/forward + reload on /trek/...).
 */
function AdminUserPathBlocker() {
  const location = useLocation();
  const navigate = useNavigate();

  useLayoutEffect(() => {
    let u = null;
    try {
      const raw = sessionStorage.getItem(USER_SESSION_KEY);
      u = raw ? JSON.parse(raw) : null;
    } catch {
      return;
    }
    if (u?.role !== "admin" || !hasAdminSecret()) return;

    const p = location.pathname;
    if (p === "/admin" || p.startsWith("/admin/")) return;
    if (p === "/login") return;

    const isUserAppPath =
      p === "/" || p.startsWith("/trek/") || p === "/profile" || p === "/register";
    if (isUserAppPath) {
      navigate("/admin", { replace: true });
    }
  }, [location.pathname, navigate]);

  return null;
}

/* ✅ Admin Route — secret in sessionStorage is source of truth (avoids stale hasAdminAccess state) */
const AdminRoute = ({ user, children }) => {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin" || !hasAdminSecret()) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  const loadStoredUser = () => {
    try {
      const raw = sessionStorage.getItem(USER_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  // Persist per-tab so refresh keeps the current page,
  // but closing the tab clears sessionStorage and returns to /login.
  const [user, setUser] = useState(() => {
    const u = loadStoredUser();
    if (u?.role === "admin" && !hasAdminSecret()) {
      try {
        sessionStorage.removeItem(USER_SESSION_KEY);
      } catch {
        // ignore
      }
      return null;
    }
    return u;
  });

  const handleLogin = (u) => {
    setUser(u);
    try {
      sessionStorage.setItem(USER_SESSION_KEY, JSON.stringify(u));
    } catch {
      // ignore storage issues
    }
  };

  const handleLogout = () => {
    setUser(null);
    clearAdminSession();
    try {
      sessionStorage.removeItem(USER_SESSION_KEY);
    } catch {
      // ignore storage issues
    }
  };

  useEffect(() => {
    const onPageShow = (event) => {
      if (!event.persisted) return;
      const path = window.location.pathname;
      try {
        const raw = sessionStorage.getItem(USER_SESSION_KEY);
        const u = raw ? JSON.parse(raw) : null;
        if (u?.role === "admin" && path !== "/admin" && !path.startsWith("/admin/") && path !== "/login") {
          const isUserAppPath =
            path === "/" || path.startsWith("/trek/") || path === "/profile" || path === "/register";
          if (isUserAppPath) {
            window.location.replace("/admin");
          }
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <Router>
      <AdminUserPathBlocker />
      <Routes>

        {/* Login */}
        <Route
          path="/login"
          element={
            !user ? (
              <Login
                onLogin={(u) => {
                  handleLogin(u);
                }}
              />
            ) : (
              <Navigate
                replace
                to={user.role === "admin" && hasAdminSecret() ? "/admin" : "/"}
              />
            )
          }
        />

        {/* Register */}
        <Route
          path="/register"
          element={
            !user
              ? <Register />
              : (
                <Navigate
                  to={user.role === "admin" && hasAdminSecret() ? "/admin" : "/"}
                  replace
                />
              )
          }
        />

        {/* Home */}
        <Route
          path="/"
          element={
            <UserRoute user={user}>
              <Home
                user={user}
                onLogout={() => {
                  handleLogout();
                }}
              />
            </UserRoute>
          }
        />

        {/* Trek Details */}
        <Route
          path="/trek/:id"
          element={
            <UserRoute user={user}>
              <TrekDetails user={user} />
            </UserRoute>
          }
        />

        <Route
          path="/book/:trekId"
          element={
            <UserRoute user={user}>
              <BookTrek user={user} />
            </UserRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <UserRoute user={user}>
              <Profile user={user} />
            </UserRoute>
          }
        />

        {/* Admin Panel */}
        <Route
          path="/admin"
          element={
            <AdminRoute user={user}>
              <AdminPanel onExitAdmin={handleLogout} />
            </AdminRoute>
          }
        />

        <Route
          path="*"
          element={
            <Navigate
              to={
                user
                  ? (user.role === "admin" && hasAdminSecret() ? "/admin" : "/")
                  : "/login"
              }
              replace
            />
          }
        />

      </Routes>
    </Router>
  );
}

export default App;
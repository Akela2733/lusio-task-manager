import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { StoreProvider, useStore } from './lib/store';
import { Toaster } from 'sonner';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Employees from './pages/Employees';
import Packages from './pages/Packages';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import EmployeeDashboard from './pages/EmployeeDashboard';
import Messages from './pages/Messages';

// ── Auth Guard ────────────────────────────────────────────────────────────────

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { state } = useStore();
  const location = useLocation();

  if (!state.currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { state } = useStore();
  const location = useLocation();

  if (!state.currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (state.currentUser.role !== 'admin') {
    return <Navigate to="/my-tasks" replace />;
  }
  return <>{children}</>;
}

function RootRedirect() {
  const { state } = useStore();
  if (!state.currentUser) return <Navigate to="/login" replace />;
  if (state.currentUser.role === 'admin') return <Navigate to="/dashboard" replace />;
  return <Navigate to="/my-tasks" replace />;
}

// ── App ───────────────────────────────────────────────────────────────────────

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />

      {/* Root redirect */}
      <Route path="/" element={<RootRedirect />} />

      {/* Admin-only routes */}
      <Route path="/dashboard" element={<RequireAdmin><Dashboard /></RequireAdmin>} />
      <Route path="/employees" element={<RequireAdmin><Employees /></RequireAdmin>} />
      <Route path="/packages" element={<RequireAdmin><Packages /></RequireAdmin>} />
      <Route path="/reports" element={<RequireAdmin><Reports /></RequireAdmin>} />

      {/* Shared auth routes (admin + employee) */}
      <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
      <Route path="/orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
      <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
      <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />

      {/* Employee-only routes */}
      <Route path="/my-tasks" element={<RequireAuth><EmployeeDashboard /></RequireAuth>} />

      {/* Catch-all */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toaster position="top-right" richColors theme="dark" />
    </StoreProvider>
  );
}

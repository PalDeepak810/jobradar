import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./auth/AuthProvider";
import { useAuth } from "./auth/useAuth";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import Dashboard from "./pages/Dashboard";

function RouteGate({ children, guestOnly = false }) {
  const { token, loading } = useAuth();
  if (loading) return <main className="grid min-h-screen place-items-center text-slate-500">Loading your account…</main>;
  if (guestOnly && token) return <Navigate to="/dashboard" replace />;
  if (!guestOnly && !token) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/register" element={<RouteGate guestOnly><Register /></RouteGate>} />
          <Route path="/login" element={<RouteGate guestOnly><Login /></RouteGate>} />
          <Route path="/dashboard" element={<RouteGate><Dashboard /></RouteGate>} />
          <Route path="*" element={<main className="p-10 text-center"><h1 className="text-3xl font-bold">404 - Page Not Found</h1><a className="mt-4 inline-block text-blue-600" href="/">Go home</a></main>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

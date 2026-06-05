import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Loader2, Activity, LogOut, Home } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";
import AdminPasswordGate from "./AdminPasswordGate";

const AdminLayout = () => {
  const { isAdmin, loading, user } = useAdmin();
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [gateUnlocked, setGateUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem("admin_gate_unlocked") === "1";
    } catch {
      return false;
    }
  });

  const handleSignOut = async () => {
    try {
      sessionStorage.removeItem("admin_gate_unlocked");
    } catch {}
    await signOut();
    navigate("/", { replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center" dir="rtl">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4" dir="rtl">
        <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center">
          <h1 className="text-xl font-bold mb-2">غير مصرّح</h1>
          <p className="text-sm text-muted-foreground mb-6">
            هذه الصفحة مخصّصة للمسؤولين فقط.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition"
          >
            <Home className="w-4 h-4" /> العودة للرئيسية
          </Link>
        </div>
      </div>
    );
  }

  if (!gateUnlocked) {
    return <AdminPasswordGate onUnlock={() => setGateUnlocked(true)} />;
  }

  const navItem = "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors";

  return (
    <div className="min-h-screen bg-background text-foreground" dir="rtl">
      <div className="flex flex-col md:flex-row min-h-screen">
        <aside className="md:w-64 md:min-h-screen border-b md:border-b-0 md:border-l border-border bg-card">
          <div className="p-5 border-b border-border">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary" />
              <span className="font-bold">لوحة التحكم</span>
            </Link>
            <p className="text-xs text-muted-foreground mt-2 truncate">{user.email}</p>
          </div>
          <nav className="p-3 space-y-1">
            <NavLink
              to="/admin"
              end
              className={({ isActive }) =>
                `${navItem} ${isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground"}`
              }
            >
              <Activity className="w-4 h-4" /> مراقبة الذكاء الاصطناعي
            </NavLink>
            <Link to="/subjects" className={`${navItem} hover:bg-muted text-muted-foreground`}>
              <Home className="w-4 h-4" /> تصفح المواد
            </Link>
            <button
              onClick={handleSignOut}
              className={`${navItem} w-full hover:bg-destructive/10 text-destructive`}
            >
              <LogOut className="w-4 h-4" /> تسجيل الخروج
            </button>
          </nav>
        </aside>
        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
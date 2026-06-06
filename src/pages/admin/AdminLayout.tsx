import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, LogOut, Home } from "lucide-react";

const ADMIN_SESSION_KEY = "admin_session_token";

const AdminLayout = () => {
  const navigate = useNavigate();
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ADMIN_SESSION_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!adminToken) {
      navigate("/admin-login", { replace: true });
    }
  }, [adminToken, navigate]);

  const handleLogout = () => {
    try {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {}
    setAdminToken(null);
    navigate("/admin-login", { replace: true });
  };

  if (!adminToken) {
    return null;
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
            <p className="text-xs text-muted-foreground mt-2">دخول محمي بكلمة السر فقط</p>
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
              onClick={handleLogout}
              className={`${navItem} w-full hover:bg-destructive/10 text-destructive`}
            >
              <LogOut className="w-4 h-4" /> تسجيل الخروج
            </button>
          </nav>
        </aside>
        <main className="flex-1 p-4 sm:p-8">
          <Outlet context={{ adminToken }} />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
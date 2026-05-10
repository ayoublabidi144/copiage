import { Link } from "react-router-dom";
import { LogIn, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const UserMenu = () => {
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return <div className="w-20 h-9 rounded-lg bg-muted/50 animate-pulse" />;
  }

  if (!user) {
    return (
      <Link
        to="/auth"
        className="inline-flex items-center gap-1.5 text-sm border border-border bg-background hover:bg-muted transition-colors px-3 py-2 rounded-lg"
      >
        <LogIn className="w-4 h-4" />
        <span>تسجيل الدخول</span>
      </Link>
    );
  }

  const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email;
  const avatar = user.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 px-2 py-1 rounded-lg border border-border bg-background">
        {avatar ? (
          <img src={avatar} alt={name} className="w-6 h-6 rounded-full" />
        ) : (
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
            <UserIcon className="w-3.5 h-3.5" />
          </div>
        )}
        <span className="text-xs text-foreground max-w-[100px] truncate hidden sm:inline">{name}</span>
      </div>
      <button
        onClick={signOut}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-2 py-1.5 rounded-lg hover:bg-muted transition-colors"
        title="تسجيل الخروج"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
};

export default UserMenu;

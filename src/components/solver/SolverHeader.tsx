import { Link } from "react-router-dom";
import { Brain, Sparkles, ArrowRight, History, Sun, Moon } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const subjectLabels: Record<string, string> = {
  math: "الرياضيات",
  physics: "الفيزياء",
  science: "العلوم الطبيعية",
  social: "التاريخ والجغرافيا",
  arabic: "اللغة العربية",
  french: "اللغة الفرنسية",
  english: "اللغة الإنجليزية",
  informatique: "الإعلام الآلي",
  arabic_lit: "اللغة العربية وآدابها",
  french_lit: "اللغة الفرنسية",
  english_lit: "اللغة الإنجليزية",
  social_lit: "التاريخ والجغرافيا",
  islamic: "العلوم الإسلامية",
  math_lit: "الرياضيات",
  informatique_lit: "الإعلام الآلي",
};

interface SolverHeaderProps {
  subject: string;
  onToggleSidebar?: () => void;
}

const SolverHeader = ({ subject, onToggleSidebar }: SolverHeaderProps) => {
  const { theme, toggleTheme } = useTheme();
  const { data: site } = useSiteSettings();
  const labels = (site?.subject_labels || {}) as Record<string, string>;

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between h-14 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/subjects" className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowRight className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Brain className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm">{labels[subject] || subjectLabels[subject] || "حل الفروض"}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              title="المحادثات المحفوظة"
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">المحادثات</span>
            </button>
          )}
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
      </div>
    </header>
  );
};

export default SolverHeader;

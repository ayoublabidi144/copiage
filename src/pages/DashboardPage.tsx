import { Link, useSearchParams } from "react-router-dom";
import { memo, useState } from "react";
import { motion } from "framer-motion";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import {
  Calculator, FlaskConical, BookOpen, Globe, Brain,
  Monitor, Languages, PenTool, GraduationCap, Beaker, Sparkles
} from "lucide-react";


interface Subject {
  id: string;
  label: string;
  labelFr: string;
  icon: React.ElementType;
  gradient: string;
  desc: string;
  topics: string[];
}

const scienceSubjects: Subject[] = [
  { id: "math", label: "الرياضيات", labelFr: "Mathématiques", icon: Calculator, gradient: "from-primary to-cyan-light", desc: "الدوال، المعادلات، البرهان المنطقي", topics: ["الدوال المرجعية", "المعادلات والمتراجحات", "الأعداد والحساب", "الإحصاء"] },
  { id: "physics", label: "الفيزياء", labelFr: "Physique", icon: FlaskConical, gradient: "from-violet to-violet-light", desc: "القوى، الطاقة، الكهرباء", topics: ["الحركة والسرعة", "القوى والتوازن", "الكهرباء", "الضوء"] },
  { id: "science", label: "العلوم الطبيعية", labelFr: "Sciences Naturelles", icon: Beaker, gradient: "from-primary to-violet", desc: "الخلية، التغذية، البيئة", topics: ["التغذية عند الإنسان", "الجهاز المناعي", "البيئة", "الوراثة"] },
  { id: "social", label: "التاريخ والجغرافيا", labelFr: "Histoire & Géographie", icon: Globe, gradient: "from-violet-dark to-primary", desc: "الخرائط، الجداول، التحليل", topics: ["الدوائر النسبية", "تحليل الوثائق", "الخرائط", "الجداول الإحصائية"] },
  { id: "arabic", label: "اللغة العربية", labelFr: "Langue Arabe", icon: PenTool, gradient: "from-primary to-secondary", desc: "النحو، الصرف، البلاغة", topics: ["النحو والصرف", "البلاغة", "النصوص الأدبية", "التعبير الكتابي"] },
  { id: "french", label: "اللغة الفرنسية", labelFr: "Français", icon: Languages, gradient: "from-cyan-light to-primary", desc: "Grammaire, Conjugaison, Rédaction", topics: ["Grammaire", "Conjugaison", "Compréhension", "Production écrite"] },
  { id: "english", label: "اللغة الإنجليزية", labelFr: "English", icon: GraduationCap, gradient: "from-violet-light to-violet", desc: "Grammar, Vocabulary, Writing", topics: ["Grammar", "Vocabulary", "Reading", "Writing"] },
  { id: "informatique", label: "الإعلام الآلي", labelFr: "Informatique", icon: Monitor, gradient: "from-primary to-violet-dark", desc: "البرمجة، الخوارزميات، أنظمة التشغيل", topics: ["الخوارزميات", "أنظمة التشغيل", "معالجة النصوص", "الجداول"] },
  { id: "islamic", label: "العلوم الإسلامية", labelFr: "Sciences Islamiques", icon: BookOpen, gradient: "from-primary to-violet", desc: "القرآن، الحديث، الفقه، السيرة", topics: ["القرآن الكريم", "الحديث النبوي", "الفقه", "السيرة النبوية"] },
];

const literatureSubjects: Subject[] = [
  { id: "arabic_lit", label: "اللغة العربية وآدابها", labelFr: "Langue Arabe & Littérature", icon: PenTool, gradient: "from-primary to-secondary", desc: "النحو، الصرف، البلاغة", topics: ["النحو والصرف", "البلاغة والبيان", "العروض", "النصوص الأدبية"] },
  { id: "french_lit", label: "اللغة الفرنسية", labelFr: "Français", icon: Languages, gradient: "from-cyan-light to-primary", desc: "Grammaire, Littérature, Rédaction", topics: ["Grammaire", "Littérature", "Compréhension", "Production écrite"] },
  { id: "english_lit", label: "اللغة الإنجليزية", labelFr: "English", icon: GraduationCap, gradient: "from-violet-light to-violet", desc: "Grammar, Vocabulary, Writing", topics: ["Grammar", "Vocabulary", "Reading", "Writing"] },
  { id: "social_lit", label: "التاريخ والجغرافيا", labelFr: "Histoire & Géographie", icon: Globe, gradient: "from-violet-dark to-primary", desc: "التاريخ الإسلامي، جغرافيا الجزائر", topics: ["العالم الإسلامي", "الاستعمار", "جغرافيا الجزائر", "تحليل الوثائق"] },
  { id: "islamic", label: "العلوم الإسلامية", labelFr: "Sciences Islamiques", icon: BookOpen, gradient: "from-primary to-violet", desc: "القرآن، الحديث، الفقه، السيرة", topics: ["القرآن الكريم", "الحديث النبوي", "الفقه", "السيرة النبوية"] },
  { id: "math_lit", label: "الرياضيات", labelFr: "Mathématiques", icon: Calculator, gradient: "from-primary to-cyan-light", desc: "الحساب، الهندسة، الإحصاء", topics: ["الحساب والأعداد", "الهندسة", "الدوال", "الإحصاء"] },
  { id: "informatique_lit", label: "الإعلام الآلي", labelFr: "Informatique", icon: Monitor, gradient: "from-primary to-violet-dark", desc: "معالجة النصوص، الجداول، الأنظمة", topics: ["معالجة النصوص", "الجداول", "أنظمة التشغيل", "الإنترنت"] },
];

type Branch = "science" | "literature";

const DashboardPage = () => {
  const { data: site } = useSiteSettings();
  const [searchParams] = useSearchParams();
  const [branch, setBranch] = useState<Branch>(() => {
    const param = searchParams.get("branch");
    return param === "literature" ? "literature" : "science";
  });

  const labels = (site?.subject_labels || {}) as Record<string, string>;
  const subjects = (branch === "science" ? scienceSubjects : literatureSubjects)
    .filter(sub => !site?.disabled_subjects.includes(sub.id))
    .map(sub => ({ ...sub, label: labels[sub.id] || sub.label }));

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="border-b border-border bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between h-16 px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold gradient-text">{site?.site_name || "EduDZ AI Pro"}</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/solver" className="text-sm bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">
              حل فرض جديد
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">لوحة التحكم</h1>
          <p className="text-muted-foreground mb-6">اختر الجذع المشترك ثم المادة للبدء</p>
        </motion.div>

        {/* Branch Selector */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="grid grid-cols-2 gap-3 sm:gap-4 mb-8">
          <button onClick={() => setBranch("science")}
            className={`group relative rounded-2xl border p-4 sm:p-6 text-center transition-all overflow-hidden ${
              branch === "science" ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" : "border-border bg-card hover:border-primary/40"
            }`}>
            <div className={`absolute inset-0 bg-gradient-to-br from-primary/10 to-cyan-light/5 transition-opacity ${branch === "science" ? "opacity-100" : "opacity-0 group-hover:opacity-50"}`} />
            <div className="relative z-10">
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-primary to-cyan-light flex items-center justify-center mx-auto mb-3 transition-transform ${branch === "science" ? "scale-110" : "group-hover:scale-105"}`}>
                <FlaskConical className="w-6 h-6 sm:w-7 sm:h-7 text-primary-foreground" />
              </div>
              <p className={`font-bold text-sm sm:text-base mb-0.5 ${branch === "science" ? "text-primary" : "text-foreground"}`}>جذع مشترك علوم</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Sciences & Technologie</p>
              {branch === "science" && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="mt-2 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                </motion.div>
              )}
            </div>
          </button>

          <button onClick={() => setBranch("literature")}
            className={`group relative rounded-2xl border p-4 sm:p-6 text-center transition-all overflow-hidden ${
              branch === "literature" ? "border-secondary bg-secondary/10 shadow-lg shadow-secondary/10" : "border-border bg-card hover:border-secondary/40"
            }`}>
            <div className={`absolute inset-0 bg-gradient-to-br from-violet/10 to-violet-light/5 transition-opacity ${branch === "literature" ? "opacity-100" : "opacity-0 group-hover:opacity-50"}`} />
            <div className="relative z-10">
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-violet to-violet-light flex items-center justify-center mx-auto mb-3 transition-transform ${branch === "literature" ? "scale-110" : "group-hover:scale-105"}`}>
                <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 text-primary-foreground" />
              </div>
              <p className={`font-bold text-sm sm:text-base mb-0.5 ${branch === "literature" ? "text-secondary" : "text-foreground"}`}>جذع مشترك آداب</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Lettres</p>
              {branch === "literature" && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="mt-2 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-secondary" />
                </motion.div>
              )}
            </div>
          </button>
        </motion.div>

        {/* Subject Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {subjects.map((sub, i) => (
            <motion.div key={sub.id}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}>
              <Link to={`/solver?subject=${sub.id}`}
                className="group block rounded-2xl border border-border bg-card p-5 card-hover overflow-hidden relative">
                <div className={`absolute inset-0 bg-gradient-to-br ${sub.gradient} opacity-0 group-hover:opacity-5 transition-opacity`} />
                <div className="relative z-10">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${sub.gradient} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                    <sub.icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <h3 className="font-bold text-foreground mb-0.5">{sub.label}</h3>
                  <p className="text-[10px] text-muted-foreground mb-2">{sub.labelFr}</p>
                  <p className="text-xs text-muted-foreground mb-3">{sub.desc}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {sub.topics.slice(0, 3).map(t => (
                      <span key={t} className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">{t}</span>
                    ))}
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default memo(DashboardPage);

import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { Brain, BookOpen, FlaskConical, Calculator, Globe, Sparkles, Upload, BarChart3, Shield, MessageSquare, GraduationCap, UserCircle2, X, Send } from "lucide-react";

const DeveloperInfoModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <div className="absolute inset-0 bg-background/70 backdrop-blur-md" />
        <motion.div
          dir="rtl"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-[92%] max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl my-auto"
        >
          <div className="pointer-events-none absolute -top-20 -right-20 w-40 h-40 bg-primary/20 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 w-40 h-40 bg-secondary/20 rounded-full blur-3xl" />

          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full flex items-center justify-center bg-muted hover:bg-destructive/10 border border-border hover:border-destructive/30 text-muted-foreground hover:text-destructive transition-all"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mb-3 glow-effect">
              <UserCircle2 className="w-9 h-9 text-primary-foreground" />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold gradient-text mb-0.5">معلومات المطور</h3>
            <p className="text-[11px] text-muted-foreground mb-4">Developer Information</p>

            <div className="w-full space-y-2 mb-4">
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/40 border border-border">
                <span className="text-[11px] text-muted-foreground">الإسم</span>
                <span className="text-sm font-semibold text-foreground">Ayoub</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/40 border border-border">
                <span className="text-[11px] text-muted-foreground">اللقب</span>
                <span className="text-sm font-semibold text-foreground">Labidi</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/40 border border-border">
                <span className="text-[11px] text-muted-foreground">العمر</span>
                <span className="text-sm font-semibold text-foreground">17 ans</span>
              </div>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5">
              <a
                href="https://wa.me/213665057673"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg bg-[#25D366] text-white font-semibold text-xs sm:text-sm shadow-lg hover:shadow-[#25D366]/40 transition-all"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <a
                href="https://t.me/Ayoublabidi2009"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg bg-[#229ED9] text-white font-semibold text-xs sm:text-sm shadow-lg hover:shadow-[#229ED9]/40 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                Telegram
              </a>
            </div>

            <button
              onClick={onClose}
              className="mt-4 w-full py-2 rounded-lg border border-border bg-muted/50 text-muted-foreground text-xs sm:text-sm font-medium hover:bg-muted hover:text-foreground transition-colors"
            >
              إغلاق
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const Navbar = memo(function Navbar() {
  const { data: site } = useSiteSettings();
  const [devOpen, setDevOpen] = useState(false);
  useEffect(() => {
    const handler = () => setDevOpen(true);
    window.addEventListener("open-dev-info", handler);
    return () => window.removeEventListener("open-dev-info", handler);
  }, []);
  return (
    <nav className="fixed top-0 inset-x-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex items-center justify-between h-16 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Brain className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-base sm:text-lg font-bold gradient-text">{site?.site_name || "EduDZ AI Pro"}</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/subjects" className="text-xs sm:text-sm bg-primary text-primary-foreground px-3 sm:px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">تصفح المواد</Link>
        </div>
      </div>
      <DeveloperInfoModal open={devOpen} onClose={() => setDevOpen(false)} />
    </nav>
  );
});

const subjects = [
  { icon: Calculator, label: "الرياضيات", color: "from-primary to-cyan-light" },
  { icon: FlaskConical, label: "الفيزياء", color: "from-violet to-violet-light" },
  { icon: BookOpen, label: "العلوم", color: "from-primary to-violet" },
  { icon: Globe, label: "الاجتماعيات", color: "from-violet-dark to-primary" },
];

const features = [
  { title: "حل منهجي ذكي", desc: "حلول مرتبة: المعطيات، القانون، التعويض، النتيجة — حسب المنهجية الجزائرية.", icon: GraduationCap, gradient: "from-primary to-cyan-light" },
  { title: "تحليل صور الفروض", desc: "ارفع صورة الفرض والذكاء الاصطناعي يحللها ويقدم حلاً كاملاً.", icon: Upload, gradient: "from-violet to-violet-light" },
  { title: "رسم بياني تلقائي", desc: "اطلب رسم دالة أو منحنى والتطبيق يرسمها تلقائياً بشكل تفاعلي.", icon: BarChart3, gradient: "from-primary to-violet" },
  { title: "معادلات LaTeX", desc: "عرض المعادلات والقوانين بصيغة رياضية احترافية باستخدام KaTeX.", icon: Sparkles, gradient: "from-violet-dark to-primary" },
  { title: "حفظ المحادثات", desc: "جميع محادثاتك محفوظة تلقائياً ويمكنك العودة إليها في أي وقت.", icon: MessageSquare, gradient: "from-primary to-cyan-light" },
  { title: "آمن وموثوق", desc: "حسابك محمي وبياناتك مشفرة بالكامل.", icon: Shield, gradient: "from-violet to-violet-light" },
];

const steps = [
  { num: "1", title: "اختر المادة", desc: "رياضيات، فيزياء، علوم، أو تاريخ وجغرافيا" },
  { num: "2", title: "اكتب السؤال أو ارفع صورة", desc: "صوّر الفرض أو اكتب التمرين مباشرة" },
  { num: "3", title: "احصل على الحل", desc: "حل منهجي مع رسوم بيانية ومعادلات" },
];

const LandingPage = () => {
  const { data: site } = useSiteSettings();
  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-28 sm:pt-32 pb-16 sm:pb-20 overflow-hidden">
        <div className="absolute top-20 right-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-glow" />
        <div className="absolute top-40 left-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: "1s" }} />

        <div className="container mx-auto px-4 sm:px-6 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-muted/50 mb-6 sm:mb-8">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs text-muted-foreground">مدعوم بالذكاء الاصطناعي</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold leading-tight mb-4 sm:mb-6">
              {site?.hero_title ? <span className="gradient-text">{site.hero_title}</span> : <>
              <span className="gradient-text">مساعدك الذكي</span>
              <br />
              <span className="text-foreground">لحل الفروض والاختبارات</span>
              </>}
            </h1>

            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed px-4">
              {site?.hero_description || <>
              منصة ذكية مخصصة لتلاميذ السنة أولى ثانوي في الجزائر.
              <br className="hidden sm:block" />
              حلول منهجية، رسوم بيانية تلقائية، وتفسيرات واضحة.
              </>}
            </p>

            <div className="flex flex-col items-center justify-center gap-3">
              <Link to="/subjects" className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-l from-primary to-secondary text-primary-foreground font-semibold hover:opacity-90 transition-opacity glow-effect text-center">
                تصفح المواد
              </Link>
              <button
                onClick={() => window.dispatchEvent(new CustomEvent("open-dev-info"))}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-l from-violet to-violet-light text-white font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-violet/30"
              >
                <UserCircle2 className="w-5 h-5" />
                معلومات المطور
              </button>
            </div>
          </motion.div>

          {/* Branch Selection */}
          <motion.div className="mt-14 sm:mt-20 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
            <Link to="/subjects?branch=science" className="group relative rounded-2xl border border-border bg-card p-6 sm:p-8 text-center card-hover overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-cyan-light/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-cyan-light flex items-center justify-center mx-auto mb-4">
                  <FlaskConical className="w-7 h-7 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-1">جذع مشترك علوم وتكنولوجيا</h3>
                <p className="text-xs text-muted-foreground">Tronc Commun Sciences & Technologie</p>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                  {["الرياضيات", "الفيزياء", "العلوم", "الإعلام الآلي"].map(s => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground">{s}</span>
                  ))}
                </div>
              </div>
            </Link>

            <Link to="/subjects?branch=literature" className="group relative rounded-2xl border border-border bg-card p-6 sm:p-8 text-center card-hover overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-violet/5 to-violet-light/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet to-violet-light flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-7 h-7 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-1">جذع مشترك آداب</h3>
                <p className="text-xs text-muted-foreground">Tronc Commun Lettres</p>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                  {["العربية وآدابها", "العلوم الإسلامية", "التاريخ", "الفرنسية"].map(s => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground">{s}</span>
                  ))}
                </div>
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-20 border-t border-border">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-12 sm:mb-16"
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            كيف يعمل <span className="gradient-text">EduDZ AI</span>؟
          </motion.h2>
          <div className="grid sm:grid-cols-3 gap-6 sm:gap-8 max-w-3xl mx-auto">
            {steps.map((step, i) => (
              <motion.div key={step.num} className="text-center"
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.15 }}>
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-4 text-primary-foreground font-bold text-lg">
                  {step.num}
                </div>
                <h3 className="font-bold text-foreground mb-1">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20 border-t border-border">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-12 sm:mb-16"
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            <span className="gradient-text">مميزات</span> تجعل التعلّم أسهل
          </motion.h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {features.map((f, i) => (
              <motion.div key={f.title} className="gradient-border rounded-xl p-5 sm:p-6 card-hover"
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-4`}>
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:py-20 border-t border-border">
        <div className="container mx-auto px-4 sm:px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} className="max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold mb-4">اكتشف <span className="gradient-text">موادك</span> الآن</h2>
            <p className="text-muted-foreground mb-8">تصفح جميع المواد وابدأ رحلتك التعليمية مع مساعدك الذكي</p>
            <Link to="/subjects" className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-l from-primary to-secondary text-primary-foreground font-semibold hover:opacity-90 transition-opacity glow-effect">
              تصفح المواد
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Brain className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm gradient-text">{site?.site_name || "EduDZ AI Pro"}</span>
          </div>
          <p className="text-muted-foreground text-xs">© 2026 {site?.site_name || "EduDZ AI Pro"} — مخصص لتلاميذ 1AS الجزائر 🇩🇿</p>
          <p className="text-muted-foreground text-xs mt-2">Developed by Ayoub Labidi</p>
        </div>
      </footer>
    </div>
  );
};

export default memo(LandingPage);

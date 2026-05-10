import { motion } from "framer-motion";
import { Brain } from "lucide-react";

interface EmptyStateProps {
  onSuggestionClick: (text: string) => void;
}

const suggestions = ["حل تمرين رياضيات", "تحليل تجربة فيزيائية", "رسم دائرة نسبية", "شرح درس"];

const EmptyState = ({ onSuggestionClick }: EmptyStateProps) => (
  <motion.div
    className="text-center py-16 sm:py-20"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
  >
    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-6 animate-float">
      <Brain className="w-8 h-8 sm:w-10 sm:h-10 text-primary-foreground" />
    </div>
    <h2 className="text-xl sm:text-2xl font-bold mb-3">مرحباً بك في حل الفروض</h2>
    <p className="text-muted-foreground max-w-md mx-auto leading-relaxed text-sm sm:text-base">
      ارفع صورة الفرض أو اكتب السؤال وسأقدم لك حلاً منهجياً مرتباً حسب المنهاج الجزائري.
    </p>
    <div className="flex flex-wrap justify-center gap-2 mt-8">
      {suggestions.map(s => (
        <button
          key={s}
          onClick={() => onSuggestionClick(s)}
          className="text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
        >
          {s}
        </button>
      ))}
    </div>
  </motion.div>
);

export default EmptyState;

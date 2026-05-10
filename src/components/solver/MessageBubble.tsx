import { memo, useState } from "react";
import { motion } from "framer-motion";
import { Copy, Check, Download } from "lucide-react";
import ChatMarkdown from "@/components/ChatMarkdown";

interface MessageBubbleProps {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

const MessageBubble = ({ role, content, images }: MessageBubbleProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* fallback */ }
  };

  const handleDownloadPdf = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8"/>
        <title>الحل - EduDZ</title>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"/>
        <style>
          body { font-family: 'IBM Plex Sans Arabic', sans-serif; padding: 2rem; direction: rtl; line-height: 2.2; font-size: 14px; }
          table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
          th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: right; white-space: nowrap; }
          th { background: #f0f9ff; font-weight: bold; }
          h2 { color: #0891b2; border-bottom: 2px solid #0891b2; padding-bottom: 4px; margin-top: 1.5rem; }
          h3 { color: #7c3aed; }
          .katex-display { text-align: center; margin: 1rem 0; direction: ltr; }
          @media print { body { padding: 1rem; } }
        </style>
      </head>
      <body>${content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${role === "user" ? "justify-start" : "justify-end"}`}
    >
      <div
        className={`w-full max-w-full sm:max-w-[90%] rounded-2xl relative group overflow-hidden break-words ${
          role === "user"
            ? "bg-muted/80 border border-border/50 p-3 sm:p-4"
            : "bg-card border border-border p-3 sm:p-5"
        }`}
        dir="rtl"
      >
        {role === "assistant" && (
          <div className="absolute top-2 left-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
            <button
              onClick={handleCopy}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all"
              title="نسخ الإجابة"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={handleDownloadPdf}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all"
              title="تحميل كـ PDF"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {images && images.length > 0 && (
          <div className="flex gap-2 mb-3 flex-wrap">
            {images.map((img, j) => (
              <img key={j} src={img} alt="uploaded" className="w-20 h-20 sm:w-28 sm:h-28 object-cover rounded-lg border border-border" />
            ))}
          </div>
        )}
        <div className={`text-[13px] sm:text-sm leading-7 sm:leading-relaxed break-words ${role === "assistant" ? "assistant-answer" : ""}`}>
          {role === "assistant" ? (
            <ChatMarkdown content={content} />
          ) : (
            <p className="whitespace-pre-wrap break-words">{content}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default memo(MessageBubble, (prev, next) =>
  prev.role === next.role &&
  prev.content === next.content &&
  prev.images === next.images
);

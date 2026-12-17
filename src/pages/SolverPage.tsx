import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/lib/chatStream";
import { useLocalConversations } from "@/hooks/useLocalConversations";
import SolverHeader from "@/components/solver/SolverHeader";
import ChatInput from "@/components/solver/ChatInput";
import EmptyState from "@/components/solver/EmptyState";
import MessageBubble from "@/components/solver/MessageBubble";
import ConversationSidebar from "@/components/solver/ConversationSidebar";
import { useAuth } from "@/hooks/useAuth";

interface Message {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

const SolverPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const subject = searchParams.get("subject") || "math";
  const authPath = `/auth?next=${encodeURIComponent(`/solver?subject=${subject}`)}`;
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const store = useLocalConversations(subject);

  const {
    conversations, activeConversationId, setActiveConversationId,
    loadingConversations, createConversation, loadMessages,
    saveMessage, deleteConversation, fetchConversations,
    renameConversation, togglePin, toggleFavorite, duplicateConversation,
  } = store;

  const handleExportConversation = async (id: string) => {
    const conv = conversations.find(c => c.id === id);
    const msgs = await loadMessages(id);
    const lines = [
      `# ${conv?.title || "محادثة"}`,
      `التاريخ: ${new Date(conv?.updated_at || Date.now()).toLocaleString("ar-DZ")}`,
      "",
      ...msgs.map(m => `## ${m.role === "user" ? "السؤال" : "الإجابة"}\n\n${m.content}\n`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(conv?.title || "chat").replace(/[^\w\u0600-\u06FF-]+/g, "_").slice(0, 50)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("تم تصدير المحادثة");
  };

  const handleDuplicate = async (id: string) => {
    const newId = await duplicateConversation(id);
    if (newId) toast.success("تم تكرار المحادثة");
    else toast.error("فشل في تكرار المحادثة");
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectConversation = async (id: string) => {
    setActiveConversationId(id);
    const dbMessages = await loadMessages(id);
    setMessages(dbMessages.map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
      images: m.images || undefined,
    })));
    setSidebarOpen(false);
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setSidebarOpen(false);
  };

  const handleSend = async () => {
    if (!input.trim() && images.length === 0) return;
    if (isLoading) return;
    if (authLoading) return;
    if (!user) {
      toast.error("يرجى تسجيل الدخول أولاً لاستخدام المحادثة.");
      navigate(authPath);
      return;
    }

    const userMsg: Message = {
      role: "user",
      content: input || "حل هذا الفرض",
      images: images.length > 0 ? [...images] : undefined,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setImages([]);
    setIsLoading(true);

    let convId = activeConversationId;
    if (!convId) {
      convId = await store.createConversation(userMsg.content.slice(0, 60));
      if (!convId) {
        toast.error("فشل في إنشاء المحادثة");
        setIsLoading(false);
        return;
      }
      setActiveConversationId(convId);
    }
    try {
      await store.saveMessage(convId, "user", userMsg.content, userMsg.images);
    } catch (e) {
      console.error("[SolverPage] saveMessage(user) failed:", e);
    }

    let assistantContent = "";
    let pendingFlush: number | null = null;

    const flushToState = () => {
      pendingFlush = null;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantContent } : m));
        }
        return [...prev, { role: "assistant", content: assistantContent }];
      });
    };

    const upsertAssistant = (chunk: string) => {
      assistantContent += chunk;
      if (pendingFlush == null) {
        pendingFlush = window.setTimeout(flushToState, 60);
      }
    };

    try {
      await streamChat({
        messages: updatedMessages,
        subject,
        onDelta: upsertAssistant,
        onDone: async () => {
          if (pendingFlush != null) { clearTimeout(pendingFlush); pendingFlush = null; }
          flushToState();
          setIsLoading(false);
          if (convId && assistantContent) {
            try {
              await store.saveMessage(convId, "assistant", assistantContent);
              store.fetchConversations();
            } catch (e) {
              console.error("[SolverPage] saveMessage(assistant) failed:", e);
            }
          }
        },
        onError: (err) => {
          if (pendingFlush != null) { clearTimeout(pendingFlush); pendingFlush = null; }
          toast.error(err);
          setIsLoading(false);
        },
      });
    } catch {
      toast.error("حدث خطأ غير متوقع");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col" dir="rtl">
      <SolverHeader
        subject={subject}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
      />

      <ConversationSidebar
        conversations={conversations}
        activeId={activeConversationId}
        loading={loadingConversations}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={handleSelectConversation}
        onNew={handleNewConversation}
        onDelete={deleteConversation}
        onRename={renameConversation}
        onTogglePin={togglePin}
        onToggleFavorite={toggleFavorite}
        onDuplicate={handleDuplicate}
        onExport={handleExportConversation}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6 sm:py-8">
          {messages.length === 0 ? (
            <EmptyState onSuggestionClick={setInput} />
          ) : (
            <div className="space-y-3 sm:space-y-5">
              <AnimatePresence>
                {messages.map((msg, i) => (
                  <MessageBubble key={i} role={msg.role} content={msg.content} images={msg.images} />
                ))}
              </AnimatePresence>
              {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-end">
                  <div className="bg-card border border-border rounded-xl p-3 sm:p-4 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span className="text-xs sm:text-sm text-muted-foreground">يتم تحليل وحل المسألة...</span>
                  </div>
                </motion.div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>
      </div>

      {!authLoading && !user && (
        <div className="border-t border-border bg-card/80 px-4 py-3" dir="rtl">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">سجّل الدخول لإرسال الأسئلة واستخدام المحادثة.</span>
            <Link to={authPath} className="shrink-0 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground">
              تسجيل الدخول
            </Link>
          </div>
        </div>
      )}
      <ChatInput input={input} setInput={setInput} images={images} setImages={setImages} isLoading={isLoading} onSend={handleSend} />
    </div>
  );
};

export default SolverPage;

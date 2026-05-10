import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare, Plus, Trash2, X, Loader2, Search, Pin, Star,
  Pencil, Copy, Download, MoreVertical, ArrowDownAZ, ArrowUpAZ, Check,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Conversation } from "@/hooks/useConversations";

type SortMode = "latest" | "oldest";

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  loading: boolean;
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDuplicate: (id: string) => void;
  onExport: (id: string) => void;
}

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  if (sameDay) return d.toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("ar-DZ", { day: "2-digit", month: "2-digit", year: "2-digit" });
};

const ConversationSidebar = ({
  conversations, activeId, loading, open,
  onClose, onSelect, onNew, onDelete, onRename,
  onTogglePin, onToggleFavorite, onDuplicate, onExport,
}: ConversationSidebarProps) => {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("latest");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = conversations.filter(c => {
      if (favoritesOnly && !c.favorite) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.last_message_preview || "").toLowerCase().includes(q)
      );
    });
    list = [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const tA = new Date(a.updated_at).getTime();
      const tB = new Date(b.updated_at).getTime();
      return sort === "latest" ? tB - tA : tA - tB;
    });
    return list;
  }, [conversations, query, sort, favoritesOnly]);

  const startEdit = (c: Conversation) => {
    setEditingId(c.id);
    setEditValue(c.title);
  };
  const commitEdit = () => {
    if (editingId && editValue.trim()) onRename(editingId, editValue.trim());
    setEditingId(null);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          />
          <motion.aside
            initial={{ x: 320 }} animate={{ x: 0 }} exit={{ x: 320 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="fixed top-0 right-0 h-full w-[88vw] max-w-sm bg-card border-l border-border z-50 flex flex-col shadow-2xl"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" />
                <h2 className="font-semibold text-sm">المحادثات المحفوظة</h2>
                <span className="text-[10px] bg-muted text-muted-foreground rounded-full px-2 py-0.5">
                  {conversations.length}
                </span>
              </div>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* New chat */}
            <button
              onClick={onNew}
              className="mx-4 mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all"
            >
              <Plus className="w-4 h-4" />
              محادثة جديدة
            </button>

            {/* Search */}
            <div className="px-4 mt-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="ابحث في المحادثات..."
                  className="w-full bg-muted/50 border border-border rounded-xl pr-9 pl-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2 px-4 mt-3">
              <button
                onClick={() => setSort(s => (s === "latest" ? "oldest" : "latest"))}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground bg-muted/50 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                {sort === "latest" ? <ArrowDownAZ className="w-3.5 h-3.5" /> : <ArrowUpAZ className="w-3.5 h-3.5" />}
                {sort === "latest" ? "الأحدث" : "الأقدم"}
              </button>
              <button
                onClick={() => setFavoritesOnly(v => !v)}
                className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
                  favoritesOnly
                    ? "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400"
                    : "bg-muted/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${favoritesOnly ? "fill-current" : ""}`} />
                المفضلة
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-3 mt-2 space-y-1.5">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <MessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-muted-foreground text-xs">
                    {query ? "لا توجد نتائج مطابقة" : "لا توجد محادثات بعد"}
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {filtered.map(conv => {
                    const isActive = activeId === conv.id;
                    const isEditing = editingId === conv.id;
                    return (
                      <motion.div
                        key={conv.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={() => !isEditing && onSelect(conv.id)}
                        className={`group relative p-3 rounded-xl cursor-pointer transition-all border ${
                          isActive
                            ? "bg-primary/10 border-primary/30"
                            : "border-transparent hover:bg-muted/60 hover:border-border"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <div className="flex flex-col items-center gap-1 mt-0.5 shrink-0">
                            {conv.pinned && <Pin className="w-3.5 h-3.5 text-primary fill-primary" />}
                            {conv.favorite && <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />}
                            {!conv.pinned && !conv.favorite && (
                              <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            {isEditing ? (
                              <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                <input
                                  autoFocus
                                  value={editValue}
                                  onChange={e => setEditValue(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === "Enter") commitEdit();
                                    if (e.key === "Escape") setEditingId(null);
                                  }}
                                  className="flex-1 bg-background border border-border rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                                />
                                <button
                                  onClick={commitEdit}
                                  className="text-primary hover:bg-primary/10 rounded p-1"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <p className="text-sm font-medium truncate">{conv.title}</p>
                                {conv.last_message_preview && (
                                  <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                    {conv.last_message_preview}
                                  </p>
                                )}
                                <p className="text-[10px] text-muted-foreground/70 mt-1">
                                  {formatDate(conv.updated_at)}
                                </p>
                              </>
                            )}
                          </div>

                          {!isEditing && (
                            <div onClick={e => e.stopPropagation()} className="shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button className="text-muted-foreground hover:text-foreground hover:bg-muted rounded p-1">
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-44">
                                  <DropdownMenuItem onClick={() => onTogglePin(conv.id)}>
                                    <Pin className="w-4 h-4 ml-2" />
                                    {conv.pinned ? "إلغاء التثبيت" : "تثبيت"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => onToggleFavorite(conv.id)}>
                                    <Star className="w-4 h-4 ml-2" />
                                    {conv.favorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => startEdit(conv)}>
                                    <Pencil className="w-4 h-4 ml-2" />
                                    إعادة تسمية
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => onDuplicate(conv.id)}>
                                    <Copy className="w-4 h-4 ml-2" />
                                    تكرار
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => onExport(conv.id)}>
                                    <Download className="w-4 h-4 ml-2" />
                                    تصدير
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => {
                                      if (confirm("حذف هذه المحادثة نهائياً؟")) onDelete(conv.id);
                                    }}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4 ml-2" />
                                    حذف
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default ConversationSidebar;

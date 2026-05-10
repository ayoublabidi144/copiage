import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

// الجداول لم تُولَّد بعد في types.ts، لذلك نستخدم any للوصول إليها بأمان
const db = supabase as any;

export interface Conversation {
  id: string;
  subject: string;
  title: string;
  created_at: string;
  updated_at: string;
  pinned: boolean;
  favorite: boolean;
  last_message_preview: string;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  images: string[] | null;
  created_at: string;
}

export function useConversations(userId: string | undefined, subject: string) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);

  const fetchConversations = useCallback(async () => {
    if (!userId) return;
    setLoadingConversations(true);
    const { data } = await db
      .from("conversations")
      .select("*")
      .eq("subject", subject)
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(200);
    setConversations((data as Conversation[]) || []);
    setLoadingConversations(false);
  }, [userId, subject]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const createConversation = useCallback(async (title: string): Promise<string | null> => {
    if (!userId) {
      console.warn("[useConversations] createConversation called without userId");
      return null;
    }
    const payload = { user_id: userId, subject, title, last_message_preview: title };
    console.log("[useConversations] creating conversation:", payload);
    const { data, error } = await db
      .from("conversations")
      .insert(payload)
      .select("id")
      .single();
    if (error || !data) {
      console.error("[useConversations] insert failed:", error);
      return null;
    }
    await fetchConversations();
    return data.id;
  }, [userId, subject, fetchConversations]);

  const loadMessages = useCallback(async (conversationId: string) => {
    const { data } = await db
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    return (data as DbMessage[]) || [];
  }, []);

  const saveMessage = useCallback(async (
    conversationId: string,
    role: "user" | "assistant",
    content: string,
    images?: string[]
  ) => {
    await db.from("messages").insert({
      conversation_id: conversationId,
      role,
      content,
      images: images && images.length > 0 ? images : null,
    });
    const preview = content.replace(/\s+/g, " ").slice(0, 120);
    const update: { updated_at: string; last_message_preview: string; title?: string } = {
      updated_at: new Date().toISOString(),
      last_message_preview: preview,
    };
    if (role === "user") update.title = content.slice(0, 60) || "محادثة جديدة";
    await db.from("conversations").update(update).eq("id", conversationId);
  }, []);

  const deleteConversation = useCallback(async (id: string) => {
    await db.from("messages").delete().eq("conversation_id", id);
    await db.from("conversations").delete().eq("id", id);
    if (activeConversationId === id) setActiveConversationId(null);
    await fetchConversations();
  }, [activeConversationId, fetchConversations]);

  const renameConversation = useCallback(async (id: string, title: string) => {
    await db.from("conversations").update({ title }).eq("id", id);
    setConversations(prev => prev.map(c => (c.id === id ? { ...c, title } : c)));
  }, []);

  const togglePin = useCallback(async (id: string) => {
    const conv = conversations.find(c => c.id === id);
    if (!conv) return;
    const next = !conv.pinned;
    await db.from("conversations").update({ pinned: next }).eq("id", id);
    await fetchConversations();
  }, [conversations, fetchConversations]);

  const toggleFavorite = useCallback(async (id: string) => {
    const conv = conversations.find(c => c.id === id);
    if (!conv) return;
    const next = !conv.favorite;
    await db.from("conversations").update({ favorite: next }).eq("id", id);
    setConversations(prev => prev.map(c => (c.id === id ? { ...c, favorite: next } : c)));
  }, [conversations]);

  const duplicateConversation = useCallback(async (id: string): Promise<string | null> => {
    if (!userId) return null;
    const original = conversations.find(c => c.id === id);
    if (!original) return null;
    const { data: newConv, error } = await db
      .from("conversations")
      .insert({
        user_id: userId,
        subject: original.subject,
        title: `${original.title} (نسخة)`,
        last_message_preview: original.last_message_preview,
      })
      .select("id")
      .single();
    if (error || !newConv) return null;
    const msgs = await loadMessages(id);
    if (msgs.length > 0) {
      await db.from("messages").insert(
        msgs.map(m => ({
          conversation_id: newConv.id,
          role: m.role,
          content: m.content,
          images: m.images,
        }))
      );
    }
    await fetchConversations();
    return newConv.id;
  }, [userId, conversations, loadMessages, fetchConversations]);

  return {
    conversations,
    activeConversationId,
    setActiveConversationId,
    loadingConversations,
    createConversation,
    loadMessages,
    saveMessage,
    deleteConversation,
    renameConversation,
    togglePin,
    toggleFavorite,
    duplicateConversation,
    fetchConversations,
  };
}

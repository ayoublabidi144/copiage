import { useState, useEffect, useCallback } from "react";
import type { Conversation, DbMessage } from "./useConversations";

const STORAGE_KEY = "edudz_local_chats_v1";

interface StoredData {
  conversations: Conversation[];
  messages: Record<string, DbMessage[]>;
}

const readStore = (): StoredData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { conversations: [], messages: {} };
    const parsed = JSON.parse(raw);
    return {
      conversations: parsed.conversations || [],
      messages: parsed.messages || {},
    };
  } catch {
    return { conversations: [], messages: {} };
  }
};

const writeStore = (data: StoredData) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or unavailable — silently ignore
  }
};

const uid = () =>
  `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export function useLocalConversations(subject: string) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);

  const fetchConversations = useCallback(async () => {
    const { conversations: all } = readStore();
    setConversations(
      all
        .filter(c => c.subject === subject)
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        })
    );
  }, [subject]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const createConversation = useCallback(async (title: string): Promise<string | null> => {
    const store = readStore();
    const now = new Date().toISOString();
    const conv: Conversation = {
      id: uid(),
      subject,
      title,
      created_at: now,
      updated_at: now,
      pinned: false,
      favorite: false,
      last_message_preview: title,
    };
    store.conversations.push(conv);
    store.messages[conv.id] = [];
    writeStore(store);
    await fetchConversations();
    return conv.id;
  }, [subject, fetchConversations]);

  const loadMessages = useCallback(async (conversationId: string): Promise<DbMessage[]> => {
    const { messages } = readStore();
    return messages[conversationId] || [];
  }, []);

  const saveMessage = useCallback(async (
    conversationId: string,
    role: "user" | "assistant",
    content: string,
    images?: string[]
  ) => {
    const store = readStore();
    const msg: DbMessage = {
      id: uid(),
      conversation_id: conversationId,
      role,
      content,
      images: images && images.length > 0 ? images : null,
      created_at: new Date().toISOString(),
    };
    store.messages[conversationId] = [...(store.messages[conversationId] || []), msg];
    const conv = store.conversations.find(c => c.id === conversationId);
    if (conv) {
      conv.updated_at = new Date().toISOString();
      conv.last_message_preview = content.replace(/\s+/g, " ").slice(0, 120);
      if (role === "user") conv.title = content.slice(0, 60) || "محادثة جديدة";
    }
    writeStore(store);
    await fetchConversations();
  }, [fetchConversations]);

  const deleteConversation = useCallback(async (id: string) => {
    const store = readStore();
    store.conversations = store.conversations.filter(c => c.id !== id);
    delete store.messages[id];
    writeStore(store);
    if (activeConversationId === id) setActiveConversationId(null);
    await fetchConversations();
  }, [activeConversationId, fetchConversations]);

  const renameConversation = useCallback(async (id: string, title: string) => {
    const store = readStore();
    const conv = store.conversations.find(c => c.id === id);
    if (conv) {
      conv.title = title;
      writeStore(store);
    }
    setConversations(prev => prev.map(c => (c.id === id ? { ...c, title } : c)));
  }, []);

  const togglePin = useCallback(async (id: string) => {
    const store = readStore();
    const conv = store.conversations.find(c => c.id === id);
    if (conv) {
      conv.pinned = !conv.pinned;
      writeStore(store);
      await fetchConversations();
    }
  }, [fetchConversations]);

  const toggleFavorite = useCallback(async (id: string) => {
    const store = readStore();
    const conv = store.conversations.find(c => c.id === id);
    if (conv) {
      conv.favorite = !conv.favorite;
      writeStore(store);
      setConversations(prev => prev.map(c => (c.id === id ? { ...c, favorite: conv.favorite } : c)));
    }
  }, []);

  const duplicateConversation = useCallback(async (id: string): Promise<string | null> => {
    const store = readStore();
    const original = store.conversations.find(c => c.id === id);
    if (!original) return null;
    const now = new Date().toISOString();
    const newId = uid();
    const newConv: Conversation = {
      ...original,
      id: newId,
      title: `${original.title} (نسخة)`,
      created_at: now,
      updated_at: now,
      pinned: false,
    };
    store.conversations.push(newConv);
    store.messages[newId] = (store.messages[id] || []).map(m => ({
      ...m,
      id: uid(),
      conversation_id: newId,
    }));
    writeStore(store);
    await fetchConversations();
    return newId;
  }, [fetchConversations]);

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

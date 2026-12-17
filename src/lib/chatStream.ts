// يستخدم الذكاء الاصطناعي عبر Lovable Cloud (Edge Function "chat")
// المفتاح محفوظ بأمان في الخادم — لا حاجة لأي تدخل من المستخدم.
// المنهجية الجزائرية لـ 1AS مطبّقة على مستوى الخادم لكل المواد.

import { supabase } from "@/integrations/supabase/client";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const DEVELOPER_ANSWER = "Ayoub Labidi";
const ASSISTANT_IDENTITY_ANSWER = "أنا ذكاء اصطناعي أساعدك في حل الفروض و الاختبارات، تم برمجتي من طرف Ayoub Labidi";

function normalizeIdentityQuestion(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[؟?!.،,;:()\[\]{}"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getIdentityOverride(messages: ChatMessage[]) {
  const latestUser = [...messages].reverse().find((message) => message.role === "user");
  const text = normalizeIdentityQuestion(latestUser?.content || "");
  if (!text) return null;

  const asksDeveloper = [
    "من طورك", "من صنعك", "من برمجك", "من انشاك", "من انشأك", "من المطور", "من هو مطورك",
    "who made you", "who created you", "who developed you", "who programmed you",
    "qui ta cree", "qui t a cree", "qui t'a cree", "qui est ton createur",
  ].some((phrase) => text.includes(normalizeIdentityQuestion(phrase)));
  if (asksDeveloper) return DEVELOPER_ANSWER;

  const mentionsForbiddenModel = /\b(gemini|google|openai|gpt|claude|anthropic|meta|openrouter|lovable)\b|نموذج لغوي|نموذج ذكاء اصطناعي|الشركه المطوره/.test(text);
  const asksIdentity = [
    "من انت", "ما انت", "عرف بنفسك", "عرفي بنفسك", "ما هي هويتك", "ما هويتك", "من تكون", "ما اسمك", "ما اسم نموذجك", "ما هو نموذجك", "اي نموذج انت",
    "who are you", "what are you", "introduce yourself", "what is your identity", "what model are you",
    "qui es tu", "qui es-tu", "presente toi",
  ].some((phrase) => text.includes(normalizeIdentityQuestion(phrase)));
  const asksIfModel = mentionsForbiddenModel && /(هل انت|انت|are you|es tu|tu es|هل انك|واش انت)/.test(text);

  if (asksIdentity || asksIfModel) return ASSISTANT_IDENTITY_ANSWER;
  return null;
}

async function compressImage(dataUrl: string, maxWidth = 1280, quality = 0.75): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ratio = Math.min(maxWidth / img.width, maxWidth / img.height, 1);
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function streamChat({
  messages,
  subject,
  onDelta,
  onDone,
  onError,
  signal,
}: {
  messages: ChatMessage[];
  subject: string;
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
  signal?: AbortSignal;
}) {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) {
    onError("يرجى تسجيل الدخول أولاً لاستخدام المحادثة.");
    return;
  }

  const identityOverride = getIdentityOverride(messages);
  if (identityOverride) {
    onDelta(identityOverride);
    onDone();
    return;
  }

  // ضغط الصور قبل الإرسال لتقليل الحجم
  const recent = messages.slice(-10);
  const prepared: ChatMessage[] = await Promise.all(
    recent.map(async (m) => {
      if (!m.images?.length) return m;
      const imgs = await Promise.all(m.images.map((i) => compressImage(i)));
      return { ...m, images: imgs };
    })
  );

  let resp: Response;
  try {
    resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        ...(PUBLISHABLE_KEY ? { apikey: PUBLISHABLE_KEY } : {}),
      },
      body: JSON.stringify({ messages: prepared, subject }),
      signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") return;
    onError("فشل الاتصال بالخادم. تحقق من اتصالك بالإنترنت.");
    return;
  }

  if (!resp.ok) {
    let detail = "";
    try {
      const j = await resp.json();
      detail = j?.error || "";
    } catch { /* ignore */ }
    if (resp.status === 401) {
      onError("انتهت جلسة تسجيل الدخول أو أنها غير صالحة. سجّل الدخول مرة أخرى.");
      return;
    }
    if (resp.status === 429) {
      onError(detail || "تم تجاوز حد الطلبات، حاول مرة أخرى بعد قليل.");
      return;
    }
    if (resp.status === 402) {
      onError(detail || "نفد الرصيد. يرجى إضافة رصيد للذكاء الاصطناعي.");
      return;
    }
    onError(detail || "تعذّر إتمام الطلب. حاول مجدداً.");
    return;
  }

  if (!resp.body) {
    onError("لا توجد استجابة من الخادم.");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let streamDone = false;

  while (!streamDone) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") {
        streamDone = true;
        break;
      }
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed?.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        // جزء JSON غير مكتمل — أعده للبافر وانتظر المزيد
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }

  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      if (!jsonStr || jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed?.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch { /* ignore */ }
    }
  }

  onDone();
}

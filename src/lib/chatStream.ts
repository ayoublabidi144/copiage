// يستخدم الذكاء الاصطناعي عبر Lovable Cloud (Edge Function "chat")
// المفتاح محفوظ بأمان في الخادم — لا حاجة لأي تدخل من المستخدم.
// المنهجية الجزائرية لـ 1AS مطبّقة على مستوى الخادم لكل المواد.

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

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
        ...(PUBLISHABLE_KEY ? { Authorization: `Bearer ${PUBLISHABLE_KEY}` } : {}),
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

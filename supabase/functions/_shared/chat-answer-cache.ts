// إعادة إرسال الفرض نفسه يجب أن تعيد الإجابة المعتمدة نفسها، لا صياغة جديدة.
export const ANSWER_PROMPT_VERSION = "2026-12-17-v1";
const STANDALONE_QUESTION_MIN_CHARS = 60;

type CachedMessage = {
  role: string;
  content: string;
  images?: string[];
};

export function normalizeQuestionText(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// الرسالة الطويلة أو المصوّرة تحمل الفرض كاملاً، فتكفي وحدها مفتاحاً للإجابة.
// السؤال القصير يعتمد على سياق المحادثة، لذلك يشمل المفتاح الرسائل السابقة.
function messagesForCache(messages: CachedMessage[]): CachedMessage[] {
  const latest = messages[messages.length - 1];
  if (
    latest &&
    (latest.images?.length ||
      normalizeQuestionText(latest.content).length >= STANDALONE_QUESTION_MIN_CHARS)
  ) {
    return [latest];
  }
  return messages;
}

function serializableMessages(messages: CachedMessage[]) {
  return messagesForCache(messages).map((message) => ({
    role: message.role,
    content: normalizeQuestionText(message.content),
    ...(message.images?.length ? { images: message.images } : {}),
  }));
}

export async function answerCacheKey(
  subject: string,
  messages: CachedMessage[],
): Promise<string | null> {
  if (!messages.length) return null;
  const payload = JSON.stringify({
    version: ANSWER_PROMPT_VERSION,
    subject,
    messages: serializableMessages(messages),
  });
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(payload),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

// نسخ الإجابة النصية من البث نفسه بعد تنقيته، لضمان تطابق المخزّن مع ما رآه الطالب.
export function captureSseAnswer(
  body: ReadableStream<Uint8Array>,
  onComplete: (answer: string) => Promise<void>,
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  let pending = "";
  let answer = "";
  let failed = false;

  function consumeLines(controller: TransformStreamDefaultController<Uint8Array>) {
    let index: number;
    while ((index = pending.indexOf("\n")) !== -1) {
      const line = pending.slice(0, index).trim();
      pending = pending.slice(index + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const parsed = JSON.parse(data);
        if (parsed?.error) failed = true;
        const content = parsed?.choices?.[0]?.delta?.content;
        if (typeof content === "string") answer += content;
      } catch {
        // لا نخزن إجابة لا نستطيع قراءتها كاملة.
        failed = true;
      }
    }
  }

  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        pending += decoder.decode(chunk, { stream: true });
        try {
          consumeLines(controller);
          controller.enqueue(chunk);
        } catch (error) {
          failed = true;
          controller.error(error);
        }
      },
      async flush(controller) {
        pending += decoder.decode();
        try {
          consumeLines(controller);
        } catch {
          failed = true;
        }
        if (!failed && answer.trim()) {
          try {
            await onComplete(answer);
          } catch {
            // فشل الحفظ لا يمنع وصول الإجابة إلى الطالب.
          }
        }
      },
    }),
  );
}

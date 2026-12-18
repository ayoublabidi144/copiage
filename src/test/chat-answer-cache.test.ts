import { describe, expect, it } from "vitest";
import {
  ANSWER_PROMPT_VERSION,
  answerCacheKey,
  captureSseAnswer,
  normalizeQuestionText,
} from "../../supabase/functions/chat/answer-cache";

const longQuestion = "حل التمرين التالي: احسب سرعة جسم قطع مسافة 100 متر خلال 20 ثانية مع كتابة القانون والتعويض والنتيجة.";

describe("stable answer cache keys", () => {
  it("normalizes harmless whitespace differences in the same question", () => {
    expect(normalizeQuestionText("  احسب   السرعة\r\n\r\n\r\nبدقة ")).toBe("احسب السرعة\n\nبدقة");
  });

  it("returns the same key when the same exercise is sent again with different spacing", async () => {
    const first = await answerCacheKey("physics", [{ role: "user", content: longQuestion }]);
    const repeated = await answerCacheKey("physics", [{ role: "user", content: ` ${longQuestion.replace("100 متر", "100  متر")}\n` }]);
    expect(repeated).toBe(first);
  });

  it("reuses the answer for a complete exercise even in a new conversation", async () => {
    const first = await answerCacheKey("physics", [{ role: "user", content: longQuestion }]);
    const newConversation = await answerCacheKey("physics", [
      { role: "user", content: "مرحباً" },
      { role: "assistant", content: "أهلاً" },
      { role: "user", content: longQuestion },
    ]);
    expect(newConversation).toBe(first);
  });

  it("keeps short follow-up questions tied to their conversation", async () => {
    const first = await answerCacheKey("math", [
      { role: "user", content: longQuestion },
      { role: "user", content: "وضح أكثر" },
    ]);
    const other = await answerCacheKey("math", [{ role: "user", content: "وضح أكثر" }]);
    expect(first).not.toBe(other);
  });

  it("separates subjects and includes images in the key", async () => {
    const physics = await answerCacheKey("physics", [{ role: "user", content: longQuestion }]);
    const math = await answerCacheKey("math", [{ role: "user", content: longQuestion }]);
    const withImage = await answerCacheKey("physics", [{ role: "user", content: longQuestion, images: ["data:image/png;base64,AA=="] }]);
    expect(math).not.toBe(physics);
    expect(withImage).not.toBe(physics);
    expect(ANSWER_PROMPT_VERSION.length).toBeGreaterThan(0);
  });
});

function sse(chunks: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

describe("SSE answer capture", () => {
  it("stores the exact streamed answer after forwarding all chunks", async () => {
    let saved = "";
    const delta = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
    const stream = captureSseAnswer(sse([
      delta("صيغة"),
      `${delta(" الجواب")}data: [DONE]\n\n`,
    ]), async (answer) => { saved = answer; });
    const forwarded = await new Response(stream).text();
    expect(saved).toBe("صيغة الجواب");
    expect(forwarded).toContain("صيغة");
    expect(forwarded).toContain("[DONE]");
  });

  it("does not store provider error frames as an answer", async () => {
    let calls = 0;
    const stream = captureSseAnswer(sse([
      'data: {"error":{"message":"failed"}}\n\n',
    ]), async () => { calls += 1; });
    await new Response(stream).text();
    expect(calls).toBe(0);
  });

  it("does not store an incomplete or empty answer", async () => {
    let calls = 0;
    const stream = captureSseAnswer(sse([
      'data: {"choices":[{"delta":{"content":',
    ]), async () => { calls += 1; });
    await new Response(stream).text();
    expect(calls).toBe(0);
  });
});

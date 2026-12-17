import { describe, expect, it } from "vitest";
import { QUESTION_ANSWER_FORMAT, withQuestionAnswerFormat } from "../../supabase/functions/chat/answer-format";

describe("per-question answer format priority", () => {
  it.each(["math", "physics", "science", "arabic", "french", "english", "history", "geography", "islamic", "civic", "tech", "computing", "social", "informatique", "arabic_lit", "french_lit", "english_lit", "social_lit", "math_lit", "informatique_lit"])("applies the global policy after the %s subject methodology", (subject) => {
    const methodology = `${subject}: subject-specific methodology`;
    const prompt = withQuestionAnswerFormat(methodology);
    expect(prompt.slice(0, methodology.length)).toBe(methodology);
    expect(prompt.slice(methodology.length).trim()).toBe(QUESTION_ANSWER_FORMAT.trim());
  });

  it("keeps the global ordering policy after conflicting direct-answer instructions", () => {
    const earlierInstruction = "اكتب الإجابات فقط وابدأ بالإجابة النهائية";
    const prompt = withQuestionAnswerFormat(earlierInstruction);
    expect(prompt.indexOf(QUESTION_ANSWER_FORMAT)).toBeGreaterThan(prompt.indexOf(earlierInstruction));
  });
});
import { beforeEach, describe, expect, it, vi } from "vitest";
import { streamChat } from "../lib/chatStream";

const getSession = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession } },
}));

describe("optional sign-in for educational chat", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    getSession.mockResolvedValue({ data: { session: null }, error: null });
  });

  it("sends a guest question and receives an answer without a session", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(
      `data: ${JSON.stringify({ choices: [{ delta: { content: "الإجابة: 4" } }] })}\n\ndata: [DONE]\n\n`,
    ));
    const onDelta = vi.fn();
    const onDone = vi.fn();
    const onError = vi.fn();
    await streamChat({ messages: [{ role: "user", content: "احسب 2+2" }], subject: "math", onDelta, onDone, onError });
    expect(fetchMock).toHaveBeenCalledOnce();
    const options = fetchMock.mock.calls[0][1]!;
    expect(new Headers(options.headers).has("Authorization")).toBe(false);
    expect(JSON.parse(options.body as string)).toEqual({ messages: [{ role: "user", content: "احسب 2+2" }], subject: "math" });
    expect(onDelta).toHaveBeenCalledWith("الإجابة: 4");
    expect(onDone).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });

  it("keeps the existing session when the visitor chooses to sign in", async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: "test-session" } }, error: null });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("data: [DONE]\n\n"));
    await streamChat({ messages: [{ role: "user", content: "احسب 2+2" }], subject: "math", onDelta: vi.fn(), onDone: vi.fn(), onError: vi.fn() });
    expect(new Headers(fetchMock.mock.calls[0][1]!.headers).get("Authorization")).toBe("Bearer test-session");
  });
});
import { describe, expect, it } from "vitest";
import { getSignedInUser } from "../../supabase/functions/_shared/require-user";

const request = (authorization?: string) => new Request("https://example.test/chat", {
  headers: authorization ? { Authorization: authorization } : {},
});

const authClient = (user: { id: string } | null, error: unknown = null) => ({
  auth: {
    getUser: async (_token: string) => ({ data: { user }, error }),
  },
});

describe("paid chat authentication", () => {
  it("rejects requests without a user session", async () => {
    expect(await getSignedInUser(request(), authClient({ id: "user-1" }))).toBeNull();
  });

  it("rejects an invalid or expired session", async () => {
    expect(await getSignedInUser(request("Bearer invalid"), authClient(null, new Error("invalid")))).toBeNull();
  });

  it("accepts a verified signed-in user", async () => {
    expect(await getSignedInUser(request("Bearer valid"), authClient({ id: "user-1" }))).toEqual({ id: "user-1" });
  });
});

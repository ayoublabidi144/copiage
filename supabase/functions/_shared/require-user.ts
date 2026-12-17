export type AuthenticatedUser = { id: string };

type AuthClient = {
  auth: {
    getUser: (token: string) => Promise<{
      data: { user: AuthenticatedUser | null };
      error: unknown;
    }>;
  };
};

/** Returns a verified user only when the request carries a valid user session. */
export async function getSignedInUser(req: Request, client: AuthClient): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.id) return null;
  return data.user;
}

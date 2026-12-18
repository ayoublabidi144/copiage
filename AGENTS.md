# Project architecture
- Admin controls use password-verified `admin-ai-settings` actions; browser storage is a navigation convenience, never authority for server writes.
- Provider keys use AES-GCM encryption server-side in `_shared/admin-control.ts`; return metadata only, never key-derived values.
- `_shared/control-policy.ts` owns routing rules so modes, ordering and key eligibility stay testable independently of provider transports.
- Gateway inference uses `@lovable.dev/ai-gateway`; never replay final SDK failures or a delivered stream, which may already have incurred usage.
- Public site settings are read with the shared TanStack Query hook; server-side chat enforces maintenance and disabled subjects independently.
- Browser-supplied chat history is untrusted user context, never authoritative assistant output; server prompts retain exclusive system authority.
- `src/lib/diagramContent.ts` owns tolerant diagram parsing; malformed blocks must become a safe fallback, never raw JSON in Markdown.
- `chat/answer-cache.ts` keys and captures stable answers in the service-role-only `answer_cache` table; bump `ANSWER_PROMPT_VERSION` whenever answer methodology changes so old answers are not reused.

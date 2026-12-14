export type Provider = { id: string; enabled: boolean; priority: number; default_model: string; display_name: string; requests_count: number };
export type Key = { id: string; provider_id: string; name: string; enabled: boolean; status: string; encrypted_key: string; requests_count: number; last_used_at: string | null; last_error: string | null; created_at: string };
export function orderProviders(providers: Provider[], mode: string) {
  return providers.filter(p => p.enabled && (mode === 'gemini_only' ? p.id === 'gemini' : mode === 'lovable_only' ? p.id === 'lovable' : true)).sort((a,b) => a.priority-b.priority || a.id.localeCompare(b.id));
}
export function usableKeys(keys: Key[], provider: string) {
  return keys.filter(k => k.provider_id === provider && k.enabled && ['untested','healthy','offline'].includes(k.status)).sort((a,b) => (a.last_used_at || '').localeCompare(b.last_used_at || '') || a.id.localeCompare(b.id));
}
export function failureStatus(status: number) { return status === 429 || status === 402 ? 'quota_exceeded' : status === 401 || status === 403 ? 'invalid' : 'offline'; }
export function canFailover(status: number) { return [400,401,402,403,404,429].includes(status); }

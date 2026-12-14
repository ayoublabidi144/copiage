import { createClient } from 'npm:@supabase/supabase-js@2';
export const adminClient = () => createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
export const password = () => Deno.env.get('ADMIN_PASSWORD') ?? Deno.env.get('ADMIN_ACCESS_PASSWORD') ?? '';
export async function validAdmin(token: string) {
  if (!password() || !token) return false;
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`admin-session-v1:${password()}`));
  const expected = Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
  if (token.length !== expected.length) return false;
  let diff=0; for(let i=0;i<expected.length;i++) diff |= token.charCodeAt(i)^expected.charCodeAt(i);
  return diff===0;
}
async function encryptionKey() {
  const seed = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!seed) throw new Error('encryption_unavailable');
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`ai-key-encryption-v1:${seed}`));
  return crypto.subtle.importKey('raw',hash,{name:'AES-GCM'},false,['encrypt','decrypt']);
}
export async function encryptKey(value: string) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const bytes = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await encryptionKey(),new TextEncoder().encode(value)));
  return btoa(String.fromCharCode(...iv))+'.'+btoa(String.fromCharCode(...bytes));
}
export async function decryptKey(value: string) {
  const [iv,cipher]=value.split('.');
  const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(atob(iv),c=>c.charCodeAt(0))},await encryptionKey(),Uint8Array.from(atob(cipher),c=>c.charCodeAt(0)));
  return new TextDecoder().decode(bytes);
}
export function safeReason(text: string, secret = '') {
  let value=secret ? text.split(secret).join('[محجوب]') : text;
  value=value.replace(/(?:https?:\/\/[^\s"<>]+\?[^\s"<>]*key=)[^\s"<>]+/gi,'[رابط محجوب]').replace(/\b(?:AIza[\w-]+|AQ\.[\w.-]+|sk-[\w-]+)\b/g,'[محجوب]');
  return value.slice(0,800);
}
export async function providerReason(r: Response, key: string) {
  const text=await r.text();
  try {const x=JSON.parse(text);return safeReason(x.error?.message || x.message || `HTTP ${r.status}`,key);} catch {return `HTTP ${r.status}`;}
}
export async function event(db: ReturnType<typeof adminClient>,provider: string,keyId: string|null,name: string|null,type: string,message: string) {
  await db.from('ai_key_events').insert({provider_id:provider,key_id:keyId,key_name:name,event_type:type,message:safeReason(message)});
}
export const bases: Record<string,string> = {groq:'https://api.groq.com/openai/v1',openrouter:'https://openrouter.ai/api/v1',deepseek:'https://api.deepseek.com',xai:'https://api.x.ai/v1'};
export async function testProvider(provider: string,key: string) {
  const url=provider==='gemini' ? `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=1` : provider==='anthropic' ? 'https://api.anthropic.com/v1/models?limit=1' : `${bases[provider]}/models`;
  const headers: Record<string,string> = provider==='gemini' ? {} : provider==='anthropic' ? {'x-api-key':key,'anthropic-version':'2023-06-01'} : {Authorization:`Bearer ${key}`};
  return fetch(url,{headers});
}

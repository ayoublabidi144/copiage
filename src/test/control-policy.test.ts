import { describe, expect, it } from 'vitest';
import { orderProviders, usableKeys, canFailover, failureStatus, type Provider, type Key } from '../../supabase/functions/_shared/control-policy';

const providers: Provider[] = ['gemini','groq','lovable'].map((id,index)=>({id,enabled:true,priority:index+1,default_model:'model',display_name:id,requests_count:0}));
describe('admin routing rules',()=>{
 it('uses configured priority for multi-provider fallback',()=>{
   expect(orderProviders([{...providers[0],priority:3},{...providers[2],priority:1}], 'multi_failover').map(p=>p.id)).toEqual(['lovable','gemini']);
 });
 it('Gemini-only does not use Lovable fallback',()=>{expect(orderProviders(providers,'gemini_only').map(p=>p.id)).toEqual(['gemini']);});
 it('Lovable-only does not send to direct providers',()=>{expect(orderProviders(providers,'lovable_only').map(p=>p.id)).toEqual(['lovable']);});
 it('auto preserves configured order and excludes disabled providers',()=>{expect(orderProviders(providers.map(p=>({...p,enabled:p.id!=='groq'})),'auto').map(p=>p.id)).toEqual(['gemini','lovable']);});
 it('does not reuse disabled, invalid or quota-exceeded keys',()=>{
   const keys=['healthy','untested','invalid','quota_exceeded'].map((status,index)=>({id:String(index),provider_id:'gemini',status,enabled:index!==0,last_used_at:null} as Key));
   expect(usableKeys(keys,'gemini').map(k=>k.id)).toEqual(['1']);
 });
 it('moves to next key on explicit quota rejection',()=>{expect(canFailover(429)).toBe(true);expect(failureStatus(429)).toBe('quota_exceeded');});
 it('does not automatically repeat ambiguous server failures',()=>{expect(canFailover(500)).toBe(false);expect(canFailover(503)).toBe(false);});
});
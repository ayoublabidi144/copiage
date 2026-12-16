import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@4.6.6';
import { adminClient, validAdmin, encryptKey, decryptKey, providerReason, testProvider, event } from '../_shared/admin-control.ts';
import { failureStatus } from '../_shared/control-policy.ts';
import { listModels } from 'npm:@lovable.dev/ai-gateway@0.2.1';
const ProviderId=z.enum(['gemini','groq','openrouter','lovable','anthropic','deepseek','xai']);
const Schema=z.object({token:z.string().min(1).max(256),action:z.enum(['getDashboard','setMode','updateProvider','reorderProviders','addKey','updateKey','deleteKey','toggleKey','resetKey','testKey','saveSite']),providerId:ProviderId.optional(),id:z.string().uuid().optional(),name:z.string().trim().min(1).max(80).optional(),key:z.string().trim().min(8).max(4096).optional(),enabled:z.boolean().optional(),model:z.string().trim().min(1).max(180).regex(/^[a-zA-Z0-9_.:/-]+$/).optional(),order:z.array(ProviderId).max(7).optional(),mode:z.enum(['multi_failover','gemini_only','lovable_only','auto']).optional(),site:z.object({site_name:z.string().trim().min(1).max(80),hero_title:z.string().max(160).nullable(),hero_description:z.string().max(500).nullable(),maintenance:z.boolean(),chat_enabled:z.boolean(),maintenance_message:z.string().min(1).max(400),disabled_subjects:z.array(z.string().max(40)).max(30),subject_labels:z.record(z.string(),z.string().max(100)).default({})}).optional()});
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST')return json({error:'method_not_allowed'},405);
 try {
  const parsed=Schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return json({error:'بيانات غير صالحة',fields:parsed.error.flatten().fieldErrors},400);
  const b=parsed.data;
  if(!await validAdmin(b.token))return json({error:'انتهت جلسة المسؤول، يرجى تسجيل الدخول مجدداً.'},401);
  const db=adminClient();
  const check=(r:{error:unknown})=>{if(r.error)throw new Error('storage_failed');};
  if(b.action==='getDashboard'){
    const [providers,keys,events,control,site,legacy] = await Promise.all([
      db.from('ai_providers').select('*').order('priority').order('id'),
      db.from('ai_provider_keys').select('id,provider_id,name,enabled,status,requests_count,last_used_at,last_error,created_at').order('created_at').order('id').limit(500),
      db.from('ai_key_events').select('*').order('created_at',{ascending:false}).order('id').limit(50),
      db.from('ai_control').select('*').eq('id',1).single(),db.from('site_settings').select('*').eq('id',1).single(),
      db.from('ai_settings').select('gemini_api_key').eq('id',1).maybeSingle()]);
    [providers,keys,events,control,site,legacy].forEach(check);
    // Move a previously saved single key into encrypted key storage, without exposing it.
    if(legacy.data?.gemini_api_key && !keys.data?.some(k=>k.provider_id==='gemini')){
      const saved=await db.from('ai_provider_keys').insert({provider_id:'gemini',name:'المفتاح السابق',encrypted_key:await encryptKey(legacy.data.gemini_api_key)}).select('id,provider_id,name,enabled,status,requests_count,last_used_at,last_error,created_at').single();check(saved);
      if(saved.data) keys.data?.push(saved.data);
      check(await db.from('ai_settings').update({gemini_api_key:null}).eq('id',1));
    }
    let models:string[]=[];
    try {const catalog=await listModels();if(catalog.workspace_models==='included')models=catalog.data.filter(m=>m.supported_surfaces.includes('chat-completions') && ['google/gemini-3-flash-preview','google/gemini-3.8-flash','openai/gpt-6-luna','openai/gpt-6-sol'].includes(m.id)).map(m=>m.id);}catch{/* settings remain usable during gateway outage */}
    return json({providers:providers.data,keys:keys.data,events:events.data,mode:control.data.operating_mode,site:site.data,models});
  }
  if(b.action==='saveSite') {if(!b.site)return json({error:'إعدادات الموقع مطلوبة'},400);check(await db.from('site_settings').update({...b.site,updated_at:new Date().toISOString()}).eq('id',1));return json({ok:true});}
  if(b.action==='setMode'){if(!b.mode)return json({error:'الوضع مطلوب'},400);check(await db.from('ai_control').update({operating_mode:b.mode,updated_at:new Date().toISOString()}).eq('id',1));return json({ok:true});}
  if(b.action==='reorderProviders'){
    if(!b.order || b.order.length!==7 || new Set(b.order).size!==7)return json({error:'يجب ترتيب جميع المزودين دون تكرار'},400);
    for(let i=0;i<b.order.length;i++)check(await db.from('ai_providers').update({priority:i+1}).eq('id',b.order[i]));return json({ok:true});
  }
  if(b.action==='updateProvider'){
    if(!b.providerId || (b.enabled===undefined && !b.model))return json({error:'المزود والإعداد مطلوبان'},400);
    if(b.providerId==='lovable' && b.model){const models=await listModels();if(models.workspace_models!=='included'||!models.data.some(m=>m.id===b.model&&m.supported_surfaces.includes('chat-completions')))return json({error:'النموذج غير متاح عبر بوابة Lovable'},400);}
    check(await db.from('ai_providers').update({...b.model?{default_model:b.model}:{},...b.enabled!==undefined?{enabled:b.enabled}:{}}).eq('id',b.providerId));return json({ok:true});
  }
  if(b.action==='addKey'){
    if(!b.providerId || b.providerId==='lovable' || !b.key || !b.name)return json({error:'اسم المفتاح وقيمته والمزود مطلوبة'},400);
    const count=await db.from('ai_provider_keys').select('id',{count:'exact',head:true}).eq('provider_id',b.providerId);check(count);
    if((count.count||0)>=50)return json({error:'الحد الأقصى 50 مفتاحاً لكل مزود'},400);
    const r=await db.from('ai_provider_keys').insert({provider_id:b.providerId,name:b.name,encrypted_key:await encryptKey(b.key)}).select('id').single();check(r);
    await event(db,b.providerId,r.data!.id,b.name,'added','تمت إضافة المفتاح');return json({ok:true});
  }
  if(!b.id)return json({error:'المفتاح مطلوب'},400);
  const r=await db.from('ai_provider_keys').select('*').eq('id',b.id).single();check(r);const k=r.data!;
  if(b.action==='testKey'){
    let status='offline',reason='تعذّر الاتصال بالخدمة';
    try{const key=await decryptKey(k.encrypted_key);const response=await testProvider(k.provider_id,key);status=response.ok?'healthy':failureStatus(response.status);reason=response.ok?'نجح التحقق من صلاحية المفتاح؛ توفر النموذج وحصة التوليد يُختبران أثناء الاستخدام.':await providerReason(response,key);}catch{/* never log credentials or provider request URL */}
    check(await db.from('ai_provider_keys').update({status,last_error:status==='healthy'?null:reason}).eq('id',k.id));
    await event(db,k.provider_id,k.id,k.name,'tested',reason);return json({ok:true,status,reason});
  }
  if(b.action==='deleteKey'){check(await db.from('ai_provider_keys').delete().eq('id',k.id));await event(db,k.provider_id,null,k.name,'deleted','تم حذف المفتاح');}
  if(b.action==='toggleKey'){if(b.enabled===undefined)return json({error:'الحالة مطلوبة'},400);check(await db.from('ai_provider_keys').update({enabled:b.enabled}).eq('id',k.id));await event(db,k.provider_id,k.id,k.name,b.enabled?'enabled':'disabled',b.enabled?'تم تشغيل المفتاح':'تم إيقاف المفتاح');}
  if(b.action==='resetKey'){check(await db.from('ai_provider_keys').update({status:'untested',last_error:null,enabled:true}).eq('id',k.id));await event(db,k.provider_id,k.id,k.name,'reset','أعيد تفعيل المفتاح؛ العداد محفوظ');}
  if(b.action==='updateKey'){if(!b.key && !b.name)return json({error:'أدخل القيمة الجديدة'},400);check(await db.from('ai_provider_keys').update({...b.key?{encrypted_key:await encryptKey(b.key),status:'untested',last_error:null}:{},...b.name?{name:b.name}:{}}).eq('id',k.id));await event(db,k.provider_id,k.id,b.name||k.name,'updated','تم تحديث المفتاح');}
  return json({ok:true});
 }catch{return json({error:'تعذّر حفظ أو تحميل البيانات. حاول مرة أخرى.'},500);}
});

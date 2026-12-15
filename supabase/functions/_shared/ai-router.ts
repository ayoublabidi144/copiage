import type {} from './ai-gateway/models.d.ts';
import { streamChatCompletion, GatewayError } from 'npm:@lovable.dev/ai-gateway@0.2.1';
import { adminClient,decryptKey,event,providerReason,bases } from './admin-control.ts';
import { orderProviders,usableKeys,failureStatus,canFailover,type Provider,type Key } from './control-policy.ts';
export type EducationalMessage = {role:'system'|'user'|'assistant';content:string|({type:'text';text:string}|{type:'image_url';image_url:{url:string}})[]};
export class ProviderFailure extends Error {constructor(public status:number,reason:string){super(reason);}}
function anthropicStream(body:ReadableStream<Uint8Array>) {
 let buffer='';const decoder=new TextDecoder(),encoder=new TextEncoder();
 return body.pipeThrough(new TransformStream({transform(chunk,controller){buffer+=decoder.decode(chunk,{stream:true});let index:number;while((index=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,index).trim();buffer=buffer.slice(index+1);if(!line.startsWith('data:'))continue;try{const x=JSON.parse(line.slice(5));if(x.type==='error')throw new Error('provider_stream_failed');if(x.delta?.type==='text_delta')controller.enqueue(encoder.encode(`data: ${JSON.stringify({choices:[{delta:{content:x.delta.text}}]})}\n\n`));}catch(e){if(e instanceof Error&&e.message==='provider_stream_failed')throw e;}}},flush(controller){controller.enqueue(encoder.encode('data: [DONE]\n\n'));}}));
}
async function direct(provider:Provider,key:string,messages:EducationalMessage[],gemini:(messages:EducationalMessage[],key:string,model:string)=>Promise<Response>) {
 if(provider.id==='gemini')return gemini(messages,key,provider.default_model);
 let body:unknown={model:provider.default_model,messages,stream:true};
 let url=`${bases[provider.id]}/chat/completions`,headers:Record<string,string>={'Content-Type':'application/json',Authorization:`Bearer ${key}`};
 if(provider.id==='anthropic'){
  url='https://api.anthropic.com/v1/messages';headers={'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'};
  const converted=messages.filter(m=>m.role!=='system').map(m=>({role:m.role,content:typeof m.content==='string'?m.content:m.content.map(p=>p.type==='text'?{type:'text',text:p.text}: (()=>{const match=/^data:(image\/[a-zA-Z+]+);base64,(.+)$/.exec(p.image_url.url);return match?{type:'image',source:{type:'base64',media_type:match[1],data:match[2]}}:{type:'image',source:{type:'url',url:p.image_url.url}};})())}));
  body={model:provider.default_model,system:messages.filter(m=>m.role==='system').map(m=>m.content).join('\n'),messages:converted,max_tokens:8192,stream:true};
 }
 const response=await fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
 if(!response.ok)throw new ProviderFailure(response.status,await providerReason(response,key));
 if(!response.body)throw new Error('missing_stream');
 return provider.id==='anthropic'?new Response(anthropicStream(response.body)):response;
}
const gatewayModels=['google/gemini-3-flash-preview','google/gemini-3.8-flash','openai/gpt-6-luna','openai/gpt-6-sol'] as const;
function gatewayModel(value:string) { return gatewayModels.find(m=>m===value); }
async function gateway(model:string,messages:EducationalMessage[]) {
 const selected=gatewayModel(model);
 if(!selected)throw new ProviderFailure(400,'النموذج غير مدعوم في خدمة المحادثة؛ اختر نموذجاً متاحاً في القائمة.');
 const compatible = messages.map(m => m.role === 'user' ? {role:'user' as const,content:m.content} : {role:m.role,content:typeof m.content === 'string' ? m.content : m.content.filter(p=>p.type==='text').map(p=>p.text).join('\n')});
 const stream=await (selected === 'google/gemini-3-flash-preview' ? streamChatCompletion({model:'google/gemini-3-flash-preview',messages:compatible}) : selected === 'google/gemini-3.8-flash' ? streamChatCompletion({model:'google/gemini-3.8-flash',messages:compatible}) : selected === 'openai/gpt-6-luna' ? streamChatCompletion({model:'openai/gpt-6-luna',messages:compatible}) : streamChatCompletion({model:'openai/gpt-6-sol',messages:compatible}));
 return stream.toResponse();
}
export async function routeAI(messages:EducationalMessage[],gemini:(messages:EducationalMessage[],key:string,model:string)=>Promise<Response>) {
 const db=adminClient();
 const [ps,ks,cs]=await Promise.all([db.from('ai_providers').select('*').order('priority').order('id'),db.from('ai_provider_keys').select('*').order('created_at').order('id').limit(500),db.from('ai_control').select('operating_mode').eq('id',1).single()]);
 if(ps.error||ks.error||cs.error)throw new Error('settings_unavailable');
 const mode=cs.data.operating_mode;const providers=orderProviders(ps.data as Provider[],mode);
 let last:Error=new Error('لا يوجد مزود مفعّل أو مفتاح متاح.');
 for(const p of providers){
  if(p.id==='lovable'){
   try{
    await db.rpc('record_ai_attempt',{p_provider_id:p.id,p_key_id:null});
    const response=await gateway(p.default_model,messages);
    await event(db,p.id,null,null,'active','تم استخدام بوابة Lovable');
    return response;
   }catch(e){
    last=e instanceof Error?e:new Error('تعذّر الاتصال');
    await event(db,p.id,null,null,'failed','تعذّر استخدام بوابة Lovable');
    // SDK final failures, ambiguous execution, spending and policy denials are terminal.
    if(e instanceof GatewayError)throw e;
    if(!(e instanceof ProviderFailure))throw e;
    continue;
   }
  }
  for(const k of usableKeys(ks.data as Key[],p.id)){
   try{
    await db.rpc('record_ai_attempt',{p_provider_id:p.id,p_key_id:k.id});
    const response=await direct(p,await decryptKey(k.encrypted_key),messages,gemini);
    await db.from('ai_provider_keys').update({status:'healthy',last_error:null}).eq('id',k.id);
    await event(db,p.id,k.id,k.name,'active','تم استخدام المفتاح');
    return response;
   }catch(e){
    last=e instanceof Error?e:new Error('تعذّر الاتصال');
    const status=e instanceof ProviderFailure?failureStatus(e.status):'offline';
    const reason=e instanceof ProviderFailure?e.message:'انقطع الاتصال. لم تتم إعادة الطلب لتجنب تكرار الإجابة.';
    await db.from('ai_provider_keys').update({status,last_error:reason}).eq('id',k.id);
    await event(db,p.id,k.id,k.name,status,reason);
    if(!(e instanceof ProviderFailure)||!canFailover(e.status))throw e;
    await event(db,p.id,k.id,k.name,'auto_failover','تعذّر استخدام المفتاح؛ الانتقال إلى الخيار التالي');
   }
  }
 }
 throw last;
}

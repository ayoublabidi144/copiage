import {createClient} from 'npm:@supabase/supabase-js@2';
import {corsHeaders} from 'npm:@supabase/supabase-js@2/cors';
import {z} from 'npm:zod@3.25.76';
import {handleChat} from '../_shared/chat-handler.ts';
import {SUBJECTS,safeEqual,privateMessage,splitAnswer,hashCode,extractAnswer,telegramAnswer} from './policy.ts';
const schema=z.discriminatedUnion('action',[
z.object({action:z.literal('tick')}).strict(),
z.object({action:z.literal('link'),code:z.string().regex(/^[a-f0-9]{32}$/)}).strict()]);
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
function required(name:string){const value=Deno.env.get(name);if(!value)throw new Error('التكامل غير مهيأ');return value;}
function checked(result:any):any {if(result.error)throw new Error('تعذر حفظ بيانات التكامل');return result.data;}
async function telegram(method:string,body:object):Promise<any>{
const response=await fetch(`https://connector-gateway.lovable.dev/telegram/${method}`,{
method:'POST',headers:{Authorization:`Bearer ${required('LOVABLE_API_KEY')}`,'X-Connection-Api-Key':required('TELEGRAM_API_KEY'),'Content-Type':'application/json'},body:JSON.stringify(body)});
const data=await response.json();if(!response.ok||!data.ok)throw new Error(`تعذر اتصال Telegram (${response.status})`);return data.result;
}
const send=(id:number,text:string)=>telegram('sendMessage',{chat_id:id,text});
async function photo(file:any):Promise<string>{
if(file.file_size>8*1024*1024)throw new Error('الصورة كبيرة جداً');
const meta=await telegram('getFile',{file_id:file.file_id});
if(!/^[a-zA-Z0-9_/-]+\.(jpg|jpeg|png|webp)$/.test(meta.file_path||''))throw new Error('مسار غير صالح');
const response=await fetch(`https://connector-gateway.lovable.dev/telegram/file/${meta.file_path}`,{headers:{Authorization:`Bearer ${required('LOVABLE_API_KEY')}`,'X-Connection-Api-Key':required('TELEGRAM_API_KEY')}});
if(!response.ok||!response.body)throw new Error('تعذر تنزيل الصورة');
const reader=response.body.getReader(),chunks:Uint8Array[]=[];let total=0;
while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>8*1024*1024){await reader.cancel();throw new Error('الصورة كبيرة جداً');}chunks.push(value);}
const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
const mime=/\.png$/.test(meta.file_path)?'image/png':/\.webp$/.test(meta.file_path)?'image/webp':'image/jpeg';return `data:${mime};base64,${btoa(binary)}`;
}
async function processUpdate(db:any,update:any){
const m=update.message;if(!privateMessage(m))return;
const id=m.from.id;
let person=checked(await db.from('telegram_users').select('*').eq('telegram_id',id).maybeSingle());
if(!person){
// Automatic Telegram-only account explicitly requested; auth settings are unchanged.
const created=await db.auth.admin.createUser({email:`telegram-${id}@telegram.copiage.invalid`,email_confirm:true});
if(created.error||!created.data.user)throw new Error('تعذر إنشاء الحساب');
person=checked(await db.from('telegram_users').insert({telegram_id:id,user_id:created.data.user.id}).select('*').single());
}
const text=typeof m.text==='string'?m.text:m.caption||'';
if(text.startsWith('/start')||text==='/subjects'){
await send(id,'مرحباً بك في Copiage. اختر المادة بإرسال /subject ثم رمزها:\n'+Object.entries(SUBJECTS).map(([key,value])=>`${key}: ${value}`).join('\n')+'\n/new محادثة جديدة\n/link ربط حساب الموقع\nأرسل السؤال أو صورة.');return;
}
if(text==='/link'){
if(person.linked){await send(id,'حسابك مرتبط بالفعل بالموقع.');return;}
const code=crypto.randomUUID().replaceAll('-','');
checked(await db.from('telegram_users').update({link_hash:await hashCode(code),link_expires_at:new Date(Date.now()+600000).toISOString()}).eq('telegram_id',id));
await send(id,'سجل دخولك في الموقع، وافتح https://copiage.lovable.app/telegram وأدخل هذا الرمز خلال عشر دقائق:\n'+code+'\nلا تشاركه؛ الربط ينقل محادثات البوت السابقة إلى حسابك.');return;
}
if(text==='/new'){checked(await db.from('telegram_users').update({conversation_id:null}).eq('telegram_id',id));await send(id,'تم بدء محادثة جديدة.');return;}
if(text.startsWith('/subject ')){
const subject=text.slice(9).trim();if(!SUBJECTS[subject]){await send(id,'المادة غير معروفة؛ أرسل /subjects.');return;}
checked(await db.from('telegram_users').update({subject,conversation_id:null}).eq('telegram_id',id));await send(id,`المادة: ${SUBJECTS[subject]}`);return;
}
if(text.startsWith('/')){await send(id,'أرسل /start لعرض التعليمات.');return;}
const photos=m.photo||[],file=photos.length?photos[photos.length-1]:m.document;
if(m.document&&!/^image\/(jpeg|png|webp)$/.test(m.document.mime_type||'')){await send(id,'أرسل صورة JPEG أو PNG أو WebP.');return;}
const images=file?[await photo(file)]:[];
if(!text.trim()&&!images.length){await send(id,'أرسل نص السؤال أو صورة.');return;}
if(text.length>20000){await send(id,'السؤال طويل جداً.');return;}
let conversationId=person.conversation_id;
if(!conversationId){
const conv=checked(await db.from('conversations').insert({user_id:person.user_id,subject:person.subject,title:text.slice(0,60)||'فرض مصور',source:'telegram'}).select('id').single());conversationId=conv.id;
checked(await db.from('telegram_users').update({conversation_id:conversationId}).eq('telegram_id',id));
}
const conv=checked(await db.from('conversations').select('id').eq('id',conversationId).eq('user_id',person.user_id).maybeSingle());
if(!conv)throw new Error('المحادثة لم تعد متاحة؛ أرسل /new');
const owner=await db.auth.admin.getUserById(person.user_id);
if(owner.error||!owner.data.user||owner.data.user.banned_until&&Date.parse(owner.data.user.banned_until)>Date.now())throw new Error('الحساب غير متاح');
const previous=checked(await db.from('messages').select('role,content,images,created_at,id').eq('conversation_id',conversationId).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(19)).reverse();
const current={role:'user',content:text||'حل هذا الفرض',...(images.length?{images}: {})};
checked(await db.from('messages').insert({conversation_id:conversationId,...current}));
// Only an identity read from a private Telegram update and the protected mapping reaches this internal function.
// No client can supply an identity or use an API key to bypass the public chat session check.
const response=await handleChat(new Request('https://internal.copiage/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:person.subject,messages:[...previous,current]})}),{id:person.user_id});
if(!response.ok){const detail=await response.json().catch(()=>({}));await send(id,detail.error||'تعذرت الإجابة حالياً.');return;}
const answer=extractAnswer(await response.text());
checked(await db.from('messages').insert({conversation_id:conversationId,role:'assistant',content:answer}));
checked(await db.from('conversations').update({updated_at:new Date().toISOString(),last_message_preview:answer.slice(0,120)}).eq('id',conversationId).eq('user_id',person.user_id));
for(const part of splitAnswer(telegramAnswer(answer)))await send(id,part);
}
Deno.serve(async req=>{
if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
if(req.method!=='POST')return json({error:'الطريقة غير مسموحة'},405);
try{
const bearer=req.headers.get('Authorization')?.replace(/^Bearer /,'');
const worker=safeEqual(bearer||null,Deno.env.get('TELEGRAM_WORKER_SECRET')||'');
const auth=createClient(required('SUPABASE_URL'),required('SUPABASE_ANON_KEY'));
const verified=worker?null:await auth.auth.getUser(bearer||'');
if(!worker&&(verified?.error||!verified?.data.user))return json({error:'غير مصرح'},401);
if(Number(req.headers.get('Content-Length')||0)>4096)return json({error:'طلب كبير'},413);
const raw=await req.text();if(raw.length>4096)return json({error:'طلب كبير'},413);
const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)return json({error:'طلب غير صالح'},400);
const db=createClient(required('SUPABASE_URL'),required('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
if(parsed.data.action==='link'){
if(worker||!verified?.data.user)return json({error:'سجل دخولك في الموقع'},401);
const linked=checked(await db.rpc('telegram_redeem_link',{p_hash:await hashCode(parsed.data.code),p_user_id:verified.data.user.id}));
return linked?json({ok:true}):json({error:'الرمز منتهي أو مستخدم، أو البوت يعالج طلباً. حاول مجدداً.'},400);
}
if(!worker)return json({error:'غير مصرح'},403);
if(!Deno.env.get('TELEGRAM_API_KEY'))return json({error:'اتصال Telegram لم يكتمل'},503);
const offset=checked(await db.rpc('telegram_claim_tick'));if(offset===null)return json({ok:true,busy:true});let next=offset;
try{
const info=await telegram('getWebhookInfo',{});if(info.url)return json({error:'هناك Webhook فعال. يجب إيقافه قبل تشغيل Termux.'},409);
const updates=await telegram('getUpdates',{offset,limit:1,timeout:0,allowed_updates:['message']});
for(const update of updates){
if(!Number.isSafeInteger(update.update_id))throw new Error('تحديث غير صالح');
const claim=await db.from('telegram_updates').insert({update_id:update.update_id});
if(claim.error&&claim.error.code!=='23505')throw new Error('تعذر حجز التحديث');
if(!claim.error){
try{await processUpdate(db,update);checked(await db.from('telegram_updates').update({status:'completed'}).eq('update_id',update.update_id));}
catch{checked(await db.from('telegram_updates').update({status:'failed'}).eq('update_id',update.update_id));if(privateMessage(update.message))await send(update.message.chat.id,'تعذرت المعالجة. لن نعيد الطلب تلقائياً لتجنب تكرار الاستهلاك؛ أعد إرساله إذا رغبت.').catch(()=>{});}
}
next=update.update_id+1;
}
return json({ok:true,processed:updates.length});
}finally{checked(await db.from('telegram_runtime').update({next_offset:next,locked_until:new Date().toISOString()}).eq('id',1));}
}catch(error){console.error('telegram-bridge failed',error instanceof Error?error.message:'unknown');return json({error:'تعذر تنفيذ الطلب؛ تحقق من إعدادات البوت'},500);}
});

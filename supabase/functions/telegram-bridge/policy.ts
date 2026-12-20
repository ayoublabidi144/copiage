export const SUBJECTS: Record<string,string> = {
math:'رياضيات',physics:'فيزياء',science:'علوم طبيعية',arabic:'عربية',french:'فرنسية',english:'إنجليزية',history:'تاريخ',geography:'جغرافيا',islamic:'تربية إسلامية',civic:'تربية مدنية',tech:'تكنولوجيا',computing:'إعلام آلي',social:'اجتماعيات',informatique:'إعلام آلي',arabic_lit:'عربية آداب',french_lit:'فرنسية آداب',english_lit:'إنجليزية آداب',social_lit:'اجتماعيات آداب',math_lit:'رياضيات آداب',informatique_lit:'إعلام آلي آداب'};
export function safeEqual(a:string|null,b:string):boolean {
if(!a||!b||a.length!==b.length)return false;let diff=0;
for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}
export function privateMessage(m:any):boolean {
return m?.chat?.type==='private'&&Number.isSafeInteger(m?.from?.id)&&m.from.id>0&&m.chat.id===m.from.id&&!m.from.is_bot;
}
export function splitAnswer(text:string):string[] {
const chars=Array.from(text),parts:string[]=[];
for(let i=0;i<chars.length;i+=3500)parts.push(chars.slice(i,i+3500).join(''));return parts;
}
export async function hashCode(code:string):Promise<string> {
const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export function extractAnswer(sse:string):string {
let answer='',done=false;
for(const line of sse.split('\n')){
if(!line.startsWith('data:'))continue;const text=line.slice(5).trim();
if(text==='[DONE]'){done=true;continue;}const data=JSON.parse(text);
if(data.error)throw new Error('فشل توليد الإجابة');answer+=data.choices?.[0]?.delta?.content||'';
}
if(!done||!answer.trim())throw new Error('الإجابة غير مكتملة');return answer;
}
export function telegramAnswer(answer:string):string {
return answer.replace(/```(?:diagram|graph|variation)[\s\S]*?(?:```|$)/g,'[يمكنك عرض الرسم في محادثة الموقع]');
}

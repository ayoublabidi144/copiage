
## ملاحظة هامة قبل البدء
المسار `/dashboard` مستخدم حالياً لـ"تصفح المواد" مع 6 روابط من الصفحة الرئيسية.
**الحل المقترح:** نقل صفحة المواد إلى `/subjects` وتحديث روابط `LandingPage` تلقائياً، ثم استخدام `/dashboard` و `/dashboard/settings` للوحة الإدارة كما طلبت.

---

## 1) قاعدة البيانات (Migration)

```sql
-- جدول المسؤولين
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz default now()
);
alter table public.admins enable row level security;

-- security definer للتحقق من الصلاحية
create or replace function public.is_admin(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.admins where user_id = _uid)
$$;

create policy "admins read self list" on public.admins
  for select to authenticated using (public.is_admin(auth.uid()));

-- جدول الإعدادات (سطر واحد singleton)
create table public.ai_settings (
  id int primary key default 1,
  gemini_api_key text,
  updated_by uuid references auth.users(id),
  updated_at timestamptz default now(),
  constraint single_row check (id = 1)
);
alter table public.ai_settings enable row level security;

-- المسؤولون فقط يمكنهم قراءة/تحديث الإعدادات
create policy "admins read ai_settings" on public.ai_settings
  for select to authenticated using (public.is_admin(auth.uid()));
create policy "admins upsert ai_settings" on public.ai_settings
  for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

insert into public.ai_settings (id) values (1) on conflict do nothing;
```
ثم إدراج المسؤول الأول (`ayoublabidi687@gmail.com`) عبر trigger يضيفه تلقائياً عند أول تسجيل دخول بهذا البريد، أو إضافته مباشرة بعد أول تسجيل دخول له.

## 2) المصادقة عبر Google
- تفعيل provider Google عبر `supabase--configure_social_auth`.
- إضافة `/auth` (صفحة تسجيل دخول) و `/auth/callback` لمسارات React Router في `App.tsx` (الملفان موجودان فعلياً).
- زر "تسجيل الدخول عبر Google" يستخدم `lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth/callback" })`.
- الجلسة تُحفظ تلقائياً عبر `localStorage` (مُعدّ مسبقاً في `client.ts`).
- زر تسجيل خروج موجود في `UserMenu` (لا حاجة لتغيير).

## 3) لوحة التحكم
- `src/pages/admin/AdminLayout.tsx`: تخطيط داكن RTL مع `Sidebar` (روابط: نظرة عامة، الإعدادات، تسجيل خروج).
- `src/pages/admin/AdminOverview.tsx` على `/dashboard`: بطاقات تعرض حالة الاتصال (متصل/مفتاح غير صالح/غير متصل).
- `src/pages/admin/AdminSettings.tsx` على `/dashboard/settings`: 
  - حقل لصق مفتاح Gemini (`password`).
  - زر **حفظ** → upsert في `ai_settings`.
  - زر **اختبار الاتصال** → يستدعي edge function جديد `test-gemini` يُجرّب `gemini-1.5-flash`.
  - مؤشر حالة: 🟢 متصل / 🔴 مفتاح غير صالح / ⚫ غير متصل.
- حماية المسارات عبر `useAdmin()` hook يستعلم RPC `is_admin`.

## 4) تكامل Gemini في edge function `chat`
- في بداية المعالج: قراءة `ai_settings.gemini_api_key` (بصلاحية service role).
- إن وُجد مفتاح صالح: تُحقن `gemini-1.5-flash` في **بداية** `FALLBACK_MODELS` كنموذج إضافي، عبر استدعاء مباشر لـ Google Generative Language API (`generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent`) مع تحويل الرسائل من OpenAI→Gemini format ثم البث كـ SSE بنفس صيغة OpenAI.
- باقي النماذج الاحتياطية تبقى كما هي عبر Lovable Gateway → **عدم توقف الموقع أبداً**.
- إن فشل مفتاح Gemini (401/403): يتم تخطّيه تلقائياً مع تحديث حقل `last_status` في `ai_settings`.

## 5) edge function جديدة: `test-gemini`
- تستدعى من لوحة الإعدادات.
- تأخذ المفتاح من الجسم أو من DB، تستدعي endpoint بسيط، ترجع `{ status: "ok" | "invalid" | "offline" }`.
- لا تُخزّن المفتاح فيها — يبقى الإدخال عبر DB فقط.

## 6) معالجة الأخطاء وتجربة المستخدم
- جميع رسائل الخطأ بالعربية (موجودة فعلياً في `chatStream.ts`).
- إضافة `Skeleton` وحالات `Loading...` في صفحات الإدارة.
- منع crash عبر `try/catch` في جميع استدعاءات Supabase + fallback UI.

## 7) الأمن
- مفتاح Gemini يُقرأ **فقط** من edge function (service role) — لا يُرسل أبداً للواجهة بعد الحفظ (الحقل يعرض `••••••••` ويُكتب فقط).
- RLS تمنع غير المسؤولين من قراءة `ai_settings`.
- صفحات `/dashboard*` تتحقق من `is_admin` قبل العرض.

## 8) Vercel / Production
- `vercel.json` موجود ويعيد توجيه جميع المسارات إلى `/` لدعم SPA.
- لا متغيرات بيئة جديدة مطلوبة من المستخدم — كل شيء عبر Lovable Cloud secrets.
- TypeScript types ستتجدد تلقائياً بعد الـ migration.

---

## الملفات المتأثرة
**جديدة:**
- `supabase/migrations/<ts>_admin_and_ai_settings.sql`
- `supabase/functions/test-gemini/index.ts`
- `src/pages/admin/AdminLayout.tsx`
- `src/pages/admin/AdminOverview.tsx`
- `src/pages/admin/AdminSettings.tsx`
- `src/hooks/useAdmin.ts`
- `src/pages/SubjectsPage.tsx` (نسخة من DashboardPage الحالي)

**معدّلة:**
- `src/App.tsx` — إضافة مسارات admin + auth + subjects
- `src/pages/LandingPage.tsx` — تحديث 6 روابط من `/dashboard` إلى `/subjects`
- `supabase/functions/chat/index.ts` — حقن Gemini key في بداية fallback chain
- `src/pages/DashboardPage.tsx` — إعادة توجيه إلى `/subjects` (احتفاظ بالتوافق)

هل أتابع التنفيذ بهذا الشكل؟

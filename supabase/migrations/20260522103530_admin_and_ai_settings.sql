-- Admin roles + AI settings

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin(_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.admins where user_id = _uid)
$$;

drop policy if exists "admins can read admins" on public.admins;
create policy "admins can read admins" on public.admins
  for select to authenticated
  using (public.is_admin(auth.uid()));

create table if not exists public.ai_settings (
  id int primary key default 1,
  gemini_api_key text,
  last_status text,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  constraint ai_settings_singleton check (id = 1)
);
alter table public.ai_settings enable row level security;

drop policy if exists "admins read ai_settings" on public.ai_settings;
create policy "admins read ai_settings" on public.ai_settings
  for select to authenticated
  using (public.is_admin(auth.uid()));

drop policy if exists "admins update ai_settings" on public.ai_settings;
create policy "admins update ai_settings" on public.ai_settings
  for update to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "admins insert ai_settings" on public.ai_settings;
create policy "admins insert ai_settings" on public.ai_settings
  for insert to authenticated
  with check (public.is_admin(auth.uid()));

insert into public.ai_settings (id) values (1) on conflict (id) do nothing;

create or replace function public.handle_admin_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email = 'ayoublabidi687@gmail.com' then
    insert into public.admins (user_id, email)
    values (new.id, new.email)
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_admin on auth.users;
create trigger on_auth_user_created_admin
  after insert on auth.users
  for each row execute function public.handle_admin_signup();

insert into public.admins (user_id, email)
select id, email from auth.users where email = 'ayoublabidi687@gmail.com'
on conflict (user_id) do nothing;

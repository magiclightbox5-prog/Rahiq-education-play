-- Supabase SQL Editor — رحيق: ملفات أطفال منفصلة تحت حساب وليّ الأمر
-- شغّل هذا السكربت مرة واحدة في مشروع Supabase المقصود.
-- لا يخزّن بيانات دخول الطفل؛ يسجّل وليّ الأمر الدخول ويختار ملف الطفل.

create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 100),
  level smallint not null default 1 check (level between 1 and 5),
  score integer not null default 0 check (score >= 0),
  stars smallint not null default 0 check (stars between 0 and 5),
  played_at timestamptz not null default now()
);

create index if not exists children_guardian_id_idx
  on public.children (guardian_id);
create index if not exists game_sessions_child_played_at_idx
  on public.game_sessions (child_id, played_at desc);

alter table public.children enable row level security;
alter table public.game_sessions enable row level security;

-- الملفات: وليّ الأمر يقرأ/ينشئ/يعدّل/يحذف أطفاله فقط.
drop policy if exists "guardians read own children" on public.children;
create policy "guardians read own children"
  on public.children for select to authenticated
  using (guardian_id = (select auth.uid()));

drop policy if exists "guardians create own children" on public.children;
create policy "guardians create own children"
  on public.children for insert to authenticated
  with check (guardian_id = (select auth.uid()));

drop policy if exists "guardians update own children" on public.children;
create policy "guardians update own children"
  on public.children for update to authenticated
  using (guardian_id = (select auth.uid()))
  with check (guardian_id = (select auth.uid()));

drop policy if exists "guardians delete own children" on public.children;
create policy "guardians delete own children"
  on public.children for delete to authenticated
  using (guardian_id = (select auth.uid()));

-- الجلسات: يسمح فقط إذا كان الطفل مملوكًا للمستخدم الحالي.
drop policy if exists "guardians read own child sessions" on public.game_sessions;
create policy "guardians read own child sessions"
  on public.game_sessions for select to authenticated
  using (exists (
    select 1 from public.children c
    where c.id = game_sessions.child_id
      and c.guardian_id = (select auth.uid())
  ));

drop policy if exists "guardians create own child sessions" on public.game_sessions;
create policy "guardians create own child sessions"
  on public.game_sessions for insert to authenticated
  with check (exists (
    select 1 from public.children c
    where c.id = game_sessions.child_id
      and c.guardian_id = (select auth.uid())
  ));

-- مبدأ أقل صلاحية: لا توجد سياسة لتعديل/حذف جلسة لعب من العميل.
grant select, insert, update, delete on public.children to authenticated;
grant select, insert on public.game_sessions to authenticated;
revoke all on public.children from anon;
revoke all on public.game_sessions from anon;

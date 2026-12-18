-- Fitur Pro: dukungan role operator/TU, kolom disposisi tindak lanjut, dan audit log perubahan agenda.
-- Jalankan script ini di Supabase SQL Editor.

begin;

-- 1. Izinkan role 'admin' (Kepala Sekolah) dan 'operator' (TU/Operator)
alter table public.users
  drop constraint if exists users_role_single_admin;

alter table public.users
  drop constraint if exists users_role_check;

alter table public.users
  add constraint users_role_check
  check (role in ('admin', 'operator'));

-- 2. Tambahkan kolom disposisi pada tabel tindak_lanjut
alter table public.tindak_lanjut
  add column if not exists disposisi_ke text not null default '';

-- 3. Tabel audit log perubahan agenda
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  agenda_id uuid references public.agenda(id) on delete set null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.audit_logs enable row level security;

drop policy if exists "audit_logs_select_own" on public.audit_logs;
create policy "audit_logs_select_own"
  on public.audit_logs
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "audit_logs_insert_own" on public.audit_logs;
create policy "audit_logs_insert_own"
  on public.audit_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

commit;

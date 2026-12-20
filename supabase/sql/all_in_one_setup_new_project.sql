-- ============================================================================
-- AGENDAKU: All-in-One Setup untuk Supabase Baru (cfaxpsrfngfgcpqeghjo)
-- ============================================================================

-- >>> BEGIN supabase/sql/001_init_schema_and_rls.sql <<<
-- AGENDAKU initial schema + RLS
-- Jalankan file ini di Supabase SQL Editor.

begin;

create extension if not exists pgcrypto;

-- =========================================
-- ENUMS
-- =========================================
do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'agenda_category'
  ) then
    create type public.agenda_category as enum ('rapat_sekolah', 'rapat_dinas', 'kegiatan_sekolah', 'kegiatan_eksternal');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'agenda_status'
  ) then
    create type public.agenda_status as enum ('planned', 'completed');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'tindak_lanjut_status'
  ) then
    create type public.tindak_lanjut_status as enum ('pending', 'done');
  end if;
end
$$;

-- =========================================
-- HELPER FUNCTIONS
-- =========================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, role, jabatan, nip, nama_sekolah)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1), 'Pengguna'),
    'admin',
    coalesce(new.raw_user_meta_data ->> 'jabatan', ''),
    coalesce(new.raw_user_meta_data ->> 'nip', ''),
    coalesce(new.raw_user_meta_data ->> 'nama_sekolah', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.can_access_agenda_folder(object_name text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  folder text;
  agenda_id uuid;
begin
  folder := (storage.foldername(object_name))[1];

  if folder is null then
    return false;
  end if;

  begin
    agenda_id := folder::uuid;
  exception
    when invalid_text_representation then
      return false;
  end;

  return exists (
    select 1
    from public.agenda a
    where a.id = agenda_id
      and a.user_id = auth.uid()
  );
end;
$$;

grant execute on function public.can_access_agenda_folder(text) to authenticated, anon;

-- =========================================
-- TABLES
-- =========================================
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  jabatan text not null default '',
  nip text not null default '',
  nama_sekolah text not null default '',
  role text not null default 'admin',
  constraint users_role_single_admin check (role = 'admin'),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.agenda (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  judul text not null,
  kategori public.agenda_category not null default 'kegiatan_sekolah',
  tanggal_mulai timestamptz not null,
  tanggal_selesai timestamptz not null,
  lokasi text,
  deskripsi text,
  file_undangan text,
  status public.agenda_status not null default 'planned',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agenda_waktu_valid check (tanggal_selesai >= tanggal_mulai)
);

create table if not exists public.catatan (
  id uuid primary key default gen_random_uuid(),
  agenda_id uuid not null unique references public.agenda(id) on delete cascade,
  ringkasan text,
  poin_penting text,
  keputusan text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.tindak_lanjut (
  id uuid primary key default gen_random_uuid(),
  agenda_id uuid not null references public.agenda(id) on delete cascade,
  deskripsi text not null,
  deadline timestamptz,
  status public.tindak_lanjut_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.dokumentasi (
  id uuid primary key default gen_random_uuid(),
  agenda_id uuid not null references public.agenda(id) on delete cascade,
  file_url text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- =========================================
-- INDEXES
-- =========================================
create index if not exists idx_agenda_user_tanggal_mulai on public.agenda(user_id, tanggal_mulai desc);
create index if not exists idx_agenda_user_status on public.agenda(user_id, status);
create index if not exists idx_catatan_agenda_id on public.catatan(agenda_id);
create index if not exists idx_tindak_lanjut_agenda_id on public.tindak_lanjut(agenda_id);
create index if not exists idx_tindak_lanjut_deadline on public.tindak_lanjut(deadline);
create index if not exists idx_dokumentasi_agenda_id on public.dokumentasi(agenda_id);

-- =========================================
-- TRIGGERS
-- =========================================
drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
before update on public.users
for each row
execute function public.set_updated_at();

drop trigger if exists trg_agenda_updated_at on public.agenda;
create trigger trg_agenda_updated_at
before update on public.agenda
for each row
execute function public.set_updated_at();

drop trigger if exists trg_catatan_updated_at on public.catatan;
create trigger trg_catatan_updated_at
before update on public.catatan
for each row
execute function public.set_updated_at();

drop trigger if exists trg_tindak_lanjut_updated_at on public.tindak_lanjut;
create trigger trg_tindak_lanjut_updated_at
before update on public.tindak_lanjut
for each row
execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- =========================================
-- GRANTS
-- =========================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.users to authenticated;
grant select, insert, update, delete on public.agenda to authenticated;
grant select, insert, update, delete on public.catatan to authenticated;
grant select, insert, update, delete on public.tindak_lanjut to authenticated;
grant select, insert, update, delete on public.dokumentasi to authenticated;

-- =========================================
-- RLS TABLES
-- =========================================
alter table public.users enable row level security;
alter table public.agenda enable row level security;
alter table public.catatan enable row level security;
alter table public.tindak_lanjut enable row level security;
alter table public.dokumentasi enable row level security;

-- users

drop policy if exists users_select_own on public.users;
create policy users_select_own
on public.users
for select
to authenticated
using (auth.uid() = id);

drop policy if exists users_insert_own on public.users;
create policy users_insert_own
on public.users
for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists users_update_own on public.users;
create policy users_update_own
on public.users
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- agenda

drop policy if exists agenda_select_own on public.agenda;
create policy agenda_select_own
on public.agenda
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists agenda_insert_own on public.agenda;
create policy agenda_insert_own
on public.agenda
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists agenda_update_own on public.agenda;
create policy agenda_update_own
on public.agenda
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists agenda_delete_own on public.agenda;
create policy agenda_delete_own
on public.agenda
for delete
to authenticated
using (auth.uid() = user_id);

-- catatan

drop policy if exists catatan_select_own on public.catatan;
create policy catatan_select_own
on public.catatan
for select
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = catatan.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists catatan_insert_own on public.catatan;
create policy catatan_insert_own
on public.catatan
for insert
to authenticated
with check (
  exists (
    select 1
    from public.agenda a
    where a.id = catatan.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists catatan_update_own on public.catatan;
create policy catatan_update_own
on public.catatan
for update
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = catatan.agenda_id
      and a.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.agenda a
    where a.id = catatan.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists catatan_delete_own on public.catatan;
create policy catatan_delete_own
on public.catatan
for delete
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = catatan.agenda_id
      and a.user_id = auth.uid()
  )
);

-- tindak lanjut

drop policy if exists tindak_lanjut_select_own on public.tindak_lanjut;
create policy tindak_lanjut_select_own
on public.tindak_lanjut
for select
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = tindak_lanjut.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists tindak_lanjut_insert_own on public.tindak_lanjut;
create policy tindak_lanjut_insert_own
on public.tindak_lanjut
for insert
to authenticated
with check (
  exists (
    select 1
    from public.agenda a
    where a.id = tindak_lanjut.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists tindak_lanjut_update_own on public.tindak_lanjut;
create policy tindak_lanjut_update_own
on public.tindak_lanjut
for update
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = tindak_lanjut.agenda_id
      and a.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.agenda a
    where a.id = tindak_lanjut.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists tindak_lanjut_delete_own on public.tindak_lanjut;
create policy tindak_lanjut_delete_own
on public.tindak_lanjut
for delete
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = tindak_lanjut.agenda_id
      and a.user_id = auth.uid()
  )
);

-- dokumentasi

drop policy if exists dokumentasi_select_own on public.dokumentasi;
create policy dokumentasi_select_own
on public.dokumentasi
for select
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = dokumentasi.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists dokumentasi_insert_own on public.dokumentasi;
create policy dokumentasi_insert_own
on public.dokumentasi
for insert
to authenticated
with check (
  exists (
    select 1
    from public.agenda a
    where a.id = dokumentasi.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists dokumentasi_update_own on public.dokumentasi;
create policy dokumentasi_update_own
on public.dokumentasi
for update
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = dokumentasi.agenda_id
      and a.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.agenda a
    where a.id = dokumentasi.agenda_id
      and a.user_id = auth.uid()
  )
);

drop policy if exists dokumentasi_delete_own on public.dokumentasi;
create policy dokumentasi_delete_own
on public.dokumentasi
for delete
to authenticated
using (
  exists (
    select 1
    from public.agenda a
    where a.id = dokumentasi.agenda_id
      and a.user_id = auth.uid()
  )
);

-- =========================================
-- STORAGE (bucket + RLS)
-- =========================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'undangan',
  'undangan',
  true,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dokumentasi',
  'dokumentasi',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/jpg', 'image/webp']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- RLS pada storage.objects sudah dikelola Supabase (baris ALTER di-skip untuk hindari error owner).

-- Storage policy DDL pada storage.objects bisa butuh owner role (supabase_storage_admin).
-- Jika role saat ini tidak cukup, blok ini akan di-skip tanpa menggagalkan migration utama.
do $$
begin
  begin
    -- undangan policies
    drop policy if exists undangan_public_read on storage.objects;
    create policy undangan_public_read
    on storage.objects
    for select
    to public
    using (bucket_id = 'undangan');

    drop policy if exists undangan_insert_own_folder on storage.objects;
    create policy undangan_insert_own_folder
    on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'undangan'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

    drop policy if exists undangan_update_own_folder on storage.objects;
    create policy undangan_update_own_folder
    on storage.objects
    for update
    to authenticated
    using (
      bucket_id = 'undangan'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
    with check (
      bucket_id = 'undangan'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

    drop policy if exists undangan_delete_own_folder on storage.objects;
    create policy undangan_delete_own_folder
    on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'undangan'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

    -- dokumentasi policies
    drop policy if exists dokumentasi_public_read on storage.objects;
    create policy dokumentasi_public_read
    on storage.objects
    for select
    to public
    using (bucket_id = 'dokumentasi');

    drop policy if exists dokumentasi_insert_by_owner on storage.objects;
    create policy dokumentasi_insert_by_owner
    on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'dokumentasi'
      and public.can_access_agenda_folder(name)
    );

    drop policy if exists dokumentasi_update_by_owner on storage.objects;
    create policy dokumentasi_update_by_owner
    on storage.objects
    for update
    to authenticated
    using (
      bucket_id = 'dokumentasi'
      and public.can_access_agenda_folder(name)
    )
    with check (
      bucket_id = 'dokumentasi'
      and public.can_access_agenda_folder(name)
    );

    drop policy if exists dokumentasi_delete_by_owner on storage.objects;
    create policy dokumentasi_delete_by_owner
    on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'dokumentasi'
      and public.can_access_agenda_folder(name)
    );
  exception
    when insufficient_privilege then
      raise notice 'Skip storage policy creation on storage.objects: insufficient privilege. Buat policy via Storage > Policies di dashboard.';
  end;
end
$$;

commit;
-- >>> END supabase/sql/001_init_schema_and_rls.sql <<<

-- >>> BEGIN supabase/sql/002_nip_login_and_seed_user.sql <<<
-- Dukungan login menggunakan NIP + pembuatan akun kepala sekolah
-- Jalankan script ini di Supabase SQL Editor.

begin;

-- 1. Fungsi lookup email berdasarkan NIP untuk proses login
create or replace function public.get_login_email_by_nip(p_nip text)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text;
begin
  select au.email
  into v_email
  from public.users pu
  join auth.users au on au.id = pu.id
  where trim(pu.nip) = trim(p_nip)
    and au.deleted_at is null
  limit 1;

  return v_email;
end;
$$;

grant execute on function public.get_login_email_by_nip(text) to anon, authenticated;

-- 2. Buat akun user dengan NIP 197702142010011013 jika belum ada
do $$
declare
  v_user_id uuid;
  v_email text := '197702142010011013@agendaku.local';
  v_nip text := '197702142010011013';
  v_password text := 'Indrazar4#';
begin
  select id into v_user_id
  from auth.users
  where email = v_email
  limit 1;

  if v_user_id is null then
    v_user_id := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      timezone('utc', now()),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'name', 'Kepala Sekolah',
        'jabatan', 'Kepala Sekolah',
        'nip', v_nip,
        'nama_sekolah', ''
      ),
      timezone('utc', now()),
      timezone('utc', now()),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    )
    values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email),
      'email',
      v_user_id::text,
      timezone('utc', now()),
      timezone('utc', now()),
      timezone('utc', now())
    );
  end if;

  update public.users
  set
    nip = v_nip,
    jabatan = case when trim(jabatan) = '' then 'Kepala Sekolah' else jabatan end
  where id = v_user_id;
end
$$;

commit;
-- >>> END supabase/sql/002_nip_login_and_seed_user.sql <<<

-- >>> BEGIN supabase/sql/003_pro_roles_and_disposisi.sql <<<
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
-- >>> END supabase/sql/003_pro_roles_and_disposisi.sql <<<

-- >>> BEGIN supabase/sql/004_agenda_invitation_and_notes.sql <<<
-- Tambahan kolom undangan (ada/tidak + nomor surat/undangan) dan catatan lain (mis. pakaian) pada tabel agenda.
-- Jalankan script ini di Supabase SQL Editor.

begin;

alter table public.agenda
  add column if not exists ada_undangan boolean not null default false,
  add column if not exists nomor_undangan text,
  add column if not exists catatan_lain text;

commit;
-- >>> END supabase/sql/004_agenda_invitation_and_notes.sql <<<

-- >>> BEGIN supabase/sql/005_agenda_tanggal_surat_and_tl_foto.sql <<<
-- Tambahan kolom tanggal_surat pada agenda dan foto_url pada tindak_lanjut.
-- Jalankan script ini di Supabase SQL Editor.

begin;

alter table public.agenda
  add column if not exists tanggal_surat date;

alter table public.tindak_lanjut
  add column if not exists foto_url text;

alter table public.tindak_lanjut
  alter column deskripsi set default '';

commit;
-- >>> END supabase/sql/005_agenda_tanggal_surat_and_tl_foto.sql <<<

-- >>> BEGIN supabase/recommended_indexes.sql <<<
-- Rekomendasi Index SQL untuk Optimasi Query & Egress Supabase (AGENDAKU)
-- Aman dijalankan berulang di Supabase SQL Editor (non-destruktif, menggunakan IF NOT EXISTS).

-- 1. Filter kategori + rentang tanggal pada halaman /agenda, /rekap, dan /agenda/print
CREATE INDEX IF NOT EXISTS idx_agenda_user_kategori_tanggal
  ON public.agenda (user_id, kategori, tanggal_mulai DESC);

-- 2. Sortir status + tanggal_mulai pada halaman /agenda, /agenda/print, dan /api/agenda/export
CREATE INDEX IF NOT EXISTS idx_agenda_user_status_tanggal
  ON public.agenda (user_id, status, tanggal_mulai DESC);

-- 3. Deteksi bentrok jadwal (findScheduleConflicts) pada range tanggal_mulai & tanggal_selesai
CREATE INDEX IF NOT EXISTS idx_agenda_user_range_schedule
  ON public.agenda (user_id, tanggal_mulai, tanggal_selesai);

-- 4. Query dashboard untuk tindak lanjut pending berdasarkan deadline
CREATE INDEX IF NOT EXISTS idx_tindak_lanjut_status_deadline
  ON public.tindak_lanjut (status, deadline);

-- 5. Pengurutan tindak lanjut dan dokumentasi per agenda berdasarkan created_at
CREATE INDEX IF NOT EXISTS idx_tindak_lanjut_agenda_created
  ON public.tindak_lanjut (agenda_id, created_at);

CREATE INDEX IF NOT EXISTS idx_dokumentasi_agenda_created
  ON public.dokumentasi (agenda_id, created_at);
-- >>> END supabase/recommended_indexes.sql <<<



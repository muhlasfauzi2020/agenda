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

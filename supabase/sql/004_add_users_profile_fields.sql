-- Tambahan kolom profil pengguna (nama lengkap sudah ada sebelumnya).
-- Jalankan file ini jika database sudah terlanjur dibuat sebelum update profil.

begin;

alter table public.users
  add column if not exists jabatan text,
  add column if not exists nip text,
  add column if not exists nama_sekolah text;

update public.users
set
  jabatan = coalesce(jabatan, ''),
  nip = coalesce(nip, ''),
  nama_sekolah = coalesce(nama_sekolah, '')
where jabatan is null
   or nip is null
   or nama_sekolah is null;

alter table public.users
  alter column jabatan set default '',
  alter column nip set default '',
  alter column nama_sekolah set default '';

alter table public.users
  alter column jabatan set not null,
  alter column nip set not null,
  alter column nama_sekolah set not null;

commit;

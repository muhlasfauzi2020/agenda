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

-- Tambahan kolom undangan (ada/tidak + nomor surat/undangan) dan catatan lain (mis. pakaian) pada tabel agenda.
-- Jalankan script ini di Supabase SQL Editor.

begin;

alter table public.agenda
  add column if not exists ada_undangan boolean not null default false,
  add column if not exists nomor_undangan text,
  add column if not exists catatan_lain text;

commit;

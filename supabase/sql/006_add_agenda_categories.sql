-- Tambahkan nilai kategori baru pada enum public.agenda_category
-- Jalankan di Supabase SQL Editor (aman dijalankan berulang / idempotent)

alter type public.agenda_category add value if not exists 'pelatihan';
alter type public.agenda_category add value if not exists 'sosialisasi';
alter type public.agenda_category add value if not exists 'kegiatan_dinas';

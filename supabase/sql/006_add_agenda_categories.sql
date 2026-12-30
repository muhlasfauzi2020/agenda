-- LANGKAH 1: Jalankan query ini terlebih dahulu di Supabase SQL Editor
-- (aman dijalankan berulang / idempotent)

alter type public.agenda_category add value if not exists 'pelatihan';
alter type public.agenda_category add value if not exists 'sosialisasi';
alter type public.agenda_category add value if not exists 'kegiatan_dinas';

-- LANGKAH 2: Setelah Langkah 1 berhasil, jalankan query berikut di run terpisah
-- untuk menyesuaikan agenda "Cabdin Awards" menjadi Selesai & Kegiatan Dinas:
--
-- update public.agenda
-- set kategori = 'kegiatan_dinas',
--     status = 'completed'
-- where judul ilike '%Cabdin Awards%';

-- Jalankan di SQL Editor Supabase BARU (cfaxpsrfngfgcpqeghjo)
-- SETELAH data tabel dan file Storage dari proyek lama (vmwbaamwshydvfwtxyvj) selesai dipindahkan.

begin;

update public.agenda
set file_undangan = replace(
  file_undangan,
  'https://vmwbaamwshydvfwtxyvj.supabase.co',
  'https://cfaxpsrfngfgcpqeghjo.supabase.co'
)
where file_undangan like 'https://vmwbaamwshydvfwtxyvj.supabase.co%';

update public.dokumentasi
set file_url = replace(
  file_url,
  'https://vmwbaamwshydvfwtxyvj.supabase.co',
  'https://cfaxpsrfngfgcpqeghjo.supabase.co'
)
where file_url like 'https://vmwbaamwshydvfwtxyvj.supabase.co%';

update public.tindak_lanjut
set foto_url = replace(
  foto_url,
  'https://vmwbaamwshydvfwtxyvj.supabase.co',
  'https://cfaxpsrfngfgcpqeghjo.supabase.co'
)
where foto_url like 'https://vmwbaamwshydvfwtxyvj.supabase.co%';

commit;

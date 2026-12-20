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

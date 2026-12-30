export type KategoriAgenda =
  | "rapat_dinas"
  | "rapat_sekolah"
  | "pelatihan"
  | "sosialisasi"
  | "kegiatan_dinas"
  | "kegiatan_sekolah";

export type StatusAgenda = "planned" | "completed";

export type StatusTindakLanjut = "pending" | "done";

export type UserRole = "admin" | "operator";

export interface Agenda {
  id: string;
  user_id: string;
  judul: string;
  kategori: KategoriAgenda;
  tanggal_mulai: string;
  tanggal_selesai: string;
  lokasi: string | null;
  deskripsi: string | null;
  catatan_lain?: string | null;
  ada_undangan?: boolean;
  nomor_undangan?: string | null;
  tanggal_surat?: string | null;
  file_undangan: string | null;
  status: StatusAgenda;
  created_at?: string;
  updated_at?: string;
}

export interface Catatan {
  id: string;
  agenda_id: string;
  ringkasan: string | null;
  poin_penting: string | null;
  keputusan: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TindakLanjut {
  id: string;
  agenda_id: string;
  deskripsi: string;
  foto_url?: string | null;
  disposisi_ke?: string | null;
  deadline: string | null;
  status: StatusTindakLanjut;
  created_at?: string;
  updated_at?: string;
}

export interface Dokumentasi {
  id: string;
  agenda_id: string;
  file_url: string;
  created_at?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  jabatan: string;
  nip: string;
  nama_sekolah: string;
  created_at?: string;
  updated_at?: string;
}

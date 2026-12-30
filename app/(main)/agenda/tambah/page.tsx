"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AlertTriangle, ArrowLeft, Camera, Loader2, Repeat, Upload, X } from "lucide-react";
import Link from "next/link";
import {
  formatTanggal,
  formatWaktu,
  KATEGORI_OPTIONS,
  STATUS_LABELS,
  toIsoFromWibLocalInput,
} from "@/lib/utils";
import { isNotulenHtmlEmpty, sanitizeNotulenHtml } from "@/lib/rich-text";
import NotulenEditor from "@/components/agenda/NotulenEditor";
import {
  buildRecurringSlots,
  findScheduleConflicts,
  type RepeatMode,
  type ScheduleConflict,
} from "@/lib/agenda-schedule";
import type { KategoriAgenda, StatusAgenda } from "@/types";
import {
  compressImageFile,
  compressionText,
  formatBytes,
} from "@/lib/upload-compression";

const KATEGORI_OPTS: { value: KategoriAgenda; label: string }[] = KATEGORI_OPTIONS;

export default function TambahAgendaPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const fotoRef = useRef<HTMLInputElement>(null);
  const fotoPreviewUrlsRef = useRef<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [processingFoto, setProcessingFoto] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileNote, setFileNote] = useState("");
  const [fotos, setFotos] = useState<{ file: File; previewUrl: string }[]>([]);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("none");
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);

  useEffect(() => {
    const urls = fotoPreviewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const [form, setForm] = useState({
    judul: "",
    kategori: "rapat_dinas" as KategoriAgenda,
    status: "planned" as StatusAgenda,
    tanggal_mulai: "",
    tanggal_selesai: "",
    lokasi: "",
    deskripsi: "",
    catatan_lain: "",
    ada_undangan: false,
    nomor_undangan: "",
    tanggal_surat: "",
  });

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  useEffect(() => {
    let active = true;
    async function checkConflicts() {
      if (!form.tanggal_mulai || !form.tanggal_selesai) {
        if (active) setConflicts([]);
        return;
      }
      const startIso = toIsoFromWibLocalInput(form.tanggal_mulai);
      const endIso = toIsoFromWibLocalInput(form.tanggal_selesai);
      if (new Date(endIso) <= new Date(startIso)) {
        if (active) setConflicts([]);
        return;
      }
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;

      const found = await findScheduleConflicts(supabase, user.id, startIso, endIso);
      if (active) setConflicts(found);
    }
    checkConflicts();
    return () => {
      active = false;
    };
  }, [form.tanggal_mulai, form.tanggal_selesai]);

  async function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFileNote("");

    if (!picked) {
      setFile(null);
      return;
    }

    if (!picked.type.startsWith("image/")) {
      setFile(picked);
      if (picked.size > 2 * 1024 * 1024) {
        setFileNote(
          `Ukuran ${formatBytes(picked.size)}. Untuk hemat kuota, disarankan kompres PDF sebelum unggah.`
        );
      }
      return;
    }

    setProcessingFile(true);
    try {
      const compressed = await compressImageFile(picked, {
        maxWidth: 1000,
        maxHeight: 1000,
        quality: 0.72,
        minBytes: 30 * 1024,
        targetMaxBytes: 240 * 1024,
        outputType: "image/webp",
        forceOutputType: true,
      });

      setFile(compressed.file);
      setFileNote(compressionText(compressed));
    } catch {
      setFile(picked);
      setFileNote("");
    } finally {
      setProcessingFile(false);
    }
  }

  async function handlePickFotos(e: React.ChangeEvent<HTMLInputElement>) {
    const pickedFiles = Array.from(e.target.files ?? []);
    if (!pickedFiles.length) return;

    setProcessingFoto(true);
    try {
      const added: { file: File; previewUrl: string }[] = [];
      for (const sourceFile of pickedFiles) {
        if (!sourceFile.type.startsWith("image/")) continue;
        const compressed = await compressImageFile(sourceFile, {
          maxWidth: 960,
          maxHeight: 960,
          quality: 0.72,
          minBytes: 30 * 1024,
          targetMaxBytes: 220 * 1024,
          outputType: "image/webp",
          forceOutputType: true,
        });
        const previewUrl = URL.createObjectURL(compressed.file);
        fotoPreviewUrlsRef.current.push(previewUrl);
        added.push({ file: compressed.file, previewUrl });
      }
      if (added.length > 0) {
        setFotos((prev) => [...prev, ...added]);
      }
    } finally {
      setProcessingFoto(false);
      if (fotoRef.current) fotoRef.current.value = "";
    }
  }

  function handleRemoveFoto(index: number) {
    setFotos((prev) => {
      const target = prev[index];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        fotoPreviewUrlsRef.current = fotoPreviewUrlsRef.current.filter(
          (url) => url !== target.previewUrl
        );
      }
      return prev.filter((_, idx) => idx !== index);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (processingFile || processingFoto) {
      setError("Tunggu proses kompres file selesai.");
      return;
    }

    if (!form.judul.trim()) {
      setError("Nama kegiatan wajib diisi");
      return;
    }
    if (!form.tanggal_mulai) {
      setError("Tanggal mulai wajib diisi");
      return;
    }
    if (!form.tanggal_selesai) {
      setError("Tanggal selesai wajib diisi");
      return;
    }

    const supabase = createClient();

    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Sesi berakhir, silakan login kembali");
      setLoading(false);
      return;
    }

    let fileUrl: string | null = null;

    if (form.ada_undangan && file) {
      const uploadFile = file;
      const ext = uploadFile.name.split(".").pop()?.toLowerCase() || "bin";
      const safeExt = ext.replace(/[^a-z0-9]/g, "") || "bin";
      const uniqueId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : String(Date.now());
      const path = `${user.id}/${uniqueId}.${safeExt}`;
      const { data: uploaded, error: uploadErr } = await supabase.storage
        .from("undangan")
        .upload(path, uploadFile, {
          cacheControl: "31536000",
          upsert: false,
          contentType: uploadFile.type || "application/octet-stream",
        });
      if (!uploadErr && uploaded) {
        const { data: urlData } = supabase.storage
          .from("undangan")
          .getPublicUrl(uploaded.path);
        fileUrl = urlData.publicUrl;
      }
    }

    const startIso = toIsoFromWibLocalInput(form.tanggal_mulai);
    const endIso = toIsoFromWibLocalInput(form.tanggal_selesai);
    const slots = buildRecurringSlots(startIso, endIso, repeatMode);

    const rows = slots.map((slot) => ({
      user_id: user.id,
      judul: form.judul.trim(),
      kategori: form.kategori,
      tanggal_mulai: slot.tanggal_mulai,
      tanggal_selesai: slot.tanggal_selesai,
      lokasi: form.lokasi.trim() || null,
      deskripsi: isNotulenHtmlEmpty(form.deskripsi) ? null : sanitizeNotulenHtml(form.deskripsi),
      catatan_lain: form.catatan_lain.trim() || null,
      ada_undangan: form.ada_undangan,
      nomor_undangan: form.ada_undangan ? form.nomor_undangan.trim() || null : null,
      tanggal_surat: form.ada_undangan ? form.tanggal_surat || null : null,
      file_undangan: form.ada_undangan ? fileUrl : null,
      status: form.status,
    }));

    const { data: insertedAgendas, error: insertErr } = await supabase
      .from("agenda")
      .insert(rows)
      .select("id");

    if (insertErr) {
      setLoading(false);
      if (/invalid input value for enum agenda_category/i.test(insertErr.message)) {
        setError(
          `Kategori "${form.kategori}" belum aktif di database Supabase. Jalankan file supabase/sql/006_add_agenda_categories.sql di Supabase SQL Editor lalu coba simpan kembali.`
        );
      } else {
        setError(insertErr.message);
      }
      return;
    }

    if (fotos.length > 0 && insertedAgendas && insertedAgendas.length > 0) {
      const firstAgendaId = insertedAgendas[0].id;
      const dokRows: { agenda_id: string; file_url: string }[] = [];

      for (let i = 0; i < fotos.length; i += 1) {
        const uploadFile = fotos[i].file;
        const ext = uploadFile.name.split(".").pop()?.toLowerCase() || "webp";
        const safeExt = ext.replace(/[^a-z0-9]/g, "") || "webp";
        const uniqueId =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${i}`;
        const path = `${firstAgendaId}/${uniqueId}.${safeExt}`;

        const { data: uploaded, error: uploadErr } = await supabase.storage
          .from("dokumentasi")
          .upload(path, uploadFile, {
            cacheControl: "31536000",
            upsert: false,
            contentType: uploadFile.type || "image/webp",
          });

        if (!uploadErr && uploaded) {
          const { data: urlData } = supabase.storage
            .from("dokumentasi")
            .getPublicUrl(uploaded.path);
          for (const ag of insertedAgendas) {
            dokRows.push({ agenda_id: ag.id, file_url: urlData.publicUrl });
          }
        }
      }

      if (dokRows.length > 0) {
        await supabase.from("dokumentasi").insert(dokRows);
      }
    }

    setLoading(false);
    router.push("/agenda");
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <div className="page-header flex items-center gap-3">
        <Link href="/agenda" className="btn-ghost p-2 -ml-1">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="font-display font-bold text-base text-slate-800">Tambah Agenda</h1>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-5xl px-4 md:px-6 pt-4 md:pt-5 pb-8 space-y-4">
        {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3">{error}</div>}

        <div className="card space-y-3">
          <p className="section-title mb-1">Undangan</p>
          <div>
            <label className="label">Apakah ada undangan?</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setForm((f) => ({
                    ...f,
                    ada_undangan: false,
                    nomor_undangan: "",
                    tanggal_surat: "",
                  }));
                  setFile(null);
                  setFileNote("");
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                  !form.ada_undangan
                    ? "bg-primary-500 text-white border-primary-500"
                    : "bg-white text-slate-600 border-surface-200 hover:border-primary-200"
                }`}
              >
                Tidak Ada Undangan
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, ada_undangan: true }))}
                className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                  form.ada_undangan
                    ? "bg-primary-500 text-white border-primary-500"
                    : "bg-white text-slate-600 border-surface-200 hover:border-primary-200"
                }`}
              >
                Ada Undangan
              </button>
            </div>
          </div>

          {form.ada_undangan && (
            <div className="space-y-3 pt-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Nomor Surat</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Contoh: 421.3/125/SMAN1/2026"
                    value={form.nomor_undangan}
                    onChange={(e) => set("nomor_undangan", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Tanggal Surat</label>
                  <input
                    type="date"
                    className="input"
                    value={form.tanggal_surat}
                    onChange={(e) => set("tanggal_surat", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label">File Undangan (opsional)</label>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handlePickFile}
                />

                {processingFile && (
                  <p className="mb-3 inline-flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 text-xs text-primary-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Mengompres file...
                  </p>
                )}

                {file ? (
                  <div className="flex items-center gap-2 bg-primary-50 rounded-xl p-3 border border-primary-100">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-primary-700 truncate">{file.name}</p>
                      <p className="text-xs text-primary-500">{formatBytes(file.size)}</p>
                      {fileNote && <p className="text-[11px] text-primary-600 mt-0.5">{fileNote}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setFileNote("");
                        if (fileRef.current) fileRef.current.value = "";
                      }}
                      className="text-primary-400 hover:text-primary-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={processingFile || loading}
                    className="w-full border-2 border-dashed border-surface-200 rounded-xl p-5 text-center hover:border-primary-300 hover:bg-primary-50/50 transition-all disabled:opacity-60"
                  >
                    <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
                    <p className="text-sm text-slate-500 font-medium">Klik / tap untuk upload</p>
                    <p className="text-xs text-slate-400 mt-0.5">PDF, JPG, PNG (foto otomatis dikompres)</p>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="card space-y-4">
          <p className="section-title">Informasi Kegiatan</p>

          <div>
            <label className="label">
              Nama Kegiatan <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              className="input"
              placeholder="Contoh: Rapat Koordinasi Guru"
              value={form.judul}
              onChange={(e) => set("judul", e.target.value)}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">
                Kategori <span className="text-red-400">*</span>
              </label>
              <select
                className="input"
                value={form.kategori}
                onChange={(e) => set("kategori", e.target.value)}
              >
                {KATEGORI_OPTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="planned">{STATUS_LABELS.planned}</option>
                <option value="completed">{STATUS_LABELS.completed}</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">
                Mulai (WIB) <span className="text-red-400">*</span>
              </label>
              <input
                type="datetime-local"
                className="input"
                value={form.tanggal_mulai}
                onChange={(e) => set("tanggal_mulai", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">
                Selesai (WIB) <span className="text-red-400">*</span>
              </label>
              <input
                type="datetime-local"
                className="input"
                value={form.tanggal_selesai}
                onChange={(e) => set("tanggal_selesai", e.target.value)}
                required
              />
            </div>
          </div>

          {conflicts.length > 0 && (
            <div className="rounded-xl border border-accent-200 bg-accent-50 p-3 text-xs text-accent-800 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-accent-600 shrink-0" />
                Terdeteksi {conflicts.length} jadwal yang waktunya beririsan:
              </p>
              {conflicts.map((item) => (
                <p key={item.id} className="text-accent-700 pl-5">
                  • {item.judul} ({formatTanggal(item.tanggal_mulai, "d MMM")}, {formatWaktu(item.tanggal_mulai)}–{formatWaktu(item.tanggal_selesai)})
                </p>
              ))}
            </div>
          )}

          <div>
            <label className="label flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5 text-primary-500" />
              Pengulangan Jadwal
            </label>
            <select
              className="input"
              value={repeatMode}
              onChange={(e) => setRepeatMode(e.target.value as RepeatMode)}
            >
              <option value="none">Tidak berulang (1 kali)</option>
              <option value="weekly_4">Ulangi mingguan (4 pertemuan)</option>
              <option value="monthly_3">Ulangi bulanan (3 pertemuan)</option>
            </select>
          </div>

          <div>
            <label className="label">Lokasi</label>
            <input
              type="text"
              className="input"
              placeholder="Ruang rapat, Aula, dll."
              value={form.lokasi}
              onChange={(e) => set("lokasi", e.target.value)}
            />
          </div>

          <div>
            <label className="label">Isi Notulen</label>
            <NotulenEditor
              value={form.deskripsi}
              onChange={(html) => set("deskripsi", html)}
            />
          </div>
        </div>

        <div className="card space-y-3">
          <p className="section-title mb-1">Foto Kegiatan (opsional)</p>
          <input
            ref={fotoRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handlePickFotos}
          />

          {fotos.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {fotos.map((item, idx) => (
                <div
                  key={item.previewUrl}
                  className="relative aspect-square rounded-xl overflow-hidden bg-surface-100 border border-surface-200"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={`Foto kegiatan ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFoto(idx)}
                    aria-label="Hapus foto"
                    className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    {formatBytes(item.file.size)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => fotoRef.current?.click()}
            disabled={processingFoto || loading}
            className="btn-secondary w-full text-sm py-2.5"
          >
            {processingFoto ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Camera className="w-4 h-4 text-primary-600" />
            )}
            {processingFoto ? "Mengompres foto..." : "Upload Foto Kegiatan / Rapat"}
          </button>
        </div>

        <div className="flex md:justify-end">
          <button
            type="submit"
            disabled={loading || processingFile || processingFoto}
            className="btn-primary w-full py-3.5 text-base md:w-auto md:min-w-[240px]"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            {loading ? "Menyimpan..." : "Simpan Agenda"}
          </button>
        </div>
      </form>
    </div>
  );
}
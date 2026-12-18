"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Loader2, Upload, X } from "lucide-react";
import Link from "next/link";
import { KATEGORI_OPTIONS, toIsoFromWibLocalInput } from "@/lib/utils";
import type { KategoriAgenda } from "@/types";
import {
  compressImageFile,
  compressionText,
  formatBytes,
} from "@/lib/upload-compression";

const KATEGORI_OPTS: { value: KategoriAgenda; label: string }[] = KATEGORI_OPTIONS;

export default function TambahAgendaPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileNote, setFileNote] = useState("");

  const [form, setForm] = useState({
    judul: "",
    kategori: "kegiatan_sekolah" as KategoriAgenda,
    tanggal_mulai: "",
    tanggal_selesai: "",
    lokasi: "",
    deskripsi: "",
  });

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFileNote("");

    if (!picked) {
      setFile(null);
      return;
    }

    if (!picked.type.startsWith("image/")) {
      setFile(picked);
      if (picked.size > 5 * 1024 * 1024) {
        setFileNote(
          `Ukuran ${formatBytes(picked.size)}. Untuk hemat storage, disarankan kompres PDF sebelum upload.`
        );
      }
      return;
    }

    setProcessingFile(true);
    try {
      const compressed = await compressImageFile(picked, {
        maxWidth: 1920,
        maxHeight: 1920,
        quality: 0.8,
        minBytes: 220 * 1024,
        outputType: "image/jpeg",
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (processingFile) {
      setError("Tunggu proses kompres file selesai.");
      return;
    }

    if (!form.judul.trim()) {
      setError("Judul wajib diisi");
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

    if (file) {
      let uploadFile = file;

      if (uploadFile.type.startsWith("image/")) {
        const optimized = await compressImageFile(uploadFile, {
          maxWidth: 1920,
          maxHeight: 1920,
          quality: 0.8,
          minBytes: 220 * 1024,
          outputType: "image/jpeg",
          forceOutputType: true,
        });
        uploadFile = optimized.file;
      }

      const ext = uploadFile.name.split(".").pop()?.toLowerCase() || "bin";
      const safeExt = ext.replace(/[^a-z0-9]/g, "") || "bin";
      const path = `${user.id}/${Date.now()}.${safeExt}`;
      const { data: uploaded, error: uploadErr } = await supabase.storage
        .from("undangan")
        .upload(path, uploadFile, {
          cacheControl: "3600",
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

    const { error: insertErr } = await supabase.from("agenda").insert({
      user_id: user.id,
      judul: form.judul.trim(),
      kategori: form.kategori,
      tanggal_mulai: toIsoFromWibLocalInput(form.tanggal_mulai),
      tanggal_selesai: toIsoFromWibLocalInput(form.tanggal_selesai),
      lokasi: form.lokasi.trim() || null,
      deskripsi: form.deskripsi.trim() || null,
      file_undangan: fileUrl,
      status: "planned",
    });

    setLoading(false);
    if (insertErr) {
      setError(insertErr.message);
      return;
    }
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

        <div className="card space-y-4">
          <p className="section-title">Informasi Kegiatan</p>

          <div>
            <label className="label">
              Judul Kegiatan <span className="text-red-400">*</span>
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
            <label className="label">Deskripsi</label>
            <textarea
              className="input min-h-[80px] resize-none"
              placeholder="Keterangan tambahan..."
              value={form.deskripsi}
              onChange={(e) => set("deskripsi", e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <div className="card">
          <p className="section-title">File Undangan</p>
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

        <div className="flex md:justify-end">
          <button
            type="submit"
            disabled={loading || processingFile}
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
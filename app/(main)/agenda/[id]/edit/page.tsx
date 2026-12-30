"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AlertTriangle, ArrowLeft, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  formatTanggal,
  formatWaktu,
  KATEGORI_OPTIONS,
  STATUS_LABELS,
  toIsoFromWibLocalInput,
  toWibLocalInput,
} from "@/lib/utils";
import { isNotulenHtmlEmpty, sanitizeNotulenHtml } from "@/lib/rich-text";
import NotulenEditor from "@/components/agenda/NotulenEditor";
import { findScheduleConflicts, type ScheduleConflict } from "@/lib/agenda-schedule";
import type { Dokumentasi, KategoriAgenda, StatusAgenda } from "@/types";
import DokumentasiSection from "@/components/agenda/DokumentasiSection";

const KATEGORI_OPTS: { value: KategoriAgenda; label: string }[] = KATEGORI_OPTIONS;

export default function EditAgendaPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);
  const [dokumentasi, setDokumentasi] = useState<Dokumentasi[]>([]);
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

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase
        .from("agenda")
        .select(
          "id, judul, kategori, status, tanggal_mulai, tanggal_selesai, lokasi, deskripsi, catatan_lain, ada_undangan, nomor_undangan, tanggal_surat, file_undangan"
        )
        .eq("id", id)
        .single(),
      supabase
        .from("dokumentasi")
        .select("id, agenda_id, file_url")
        .eq("agenda_id", id)
        .order("created_at"),
    ]).then(([{ data }, { data: dokData }]) => {
      if (data) {
        setForm({
          judul: data.judul,
          kategori: data.kategori,
          status: (data.status as StatusAgenda) ?? "planned",
          tanggal_mulai: toWibLocalInput(data.tanggal_mulai),
          tanggal_selesai: toWibLocalInput(data.tanggal_selesai),
          lokasi: data.lokasi ?? "",
          deskripsi: data.deskripsi ?? "",
          catatan_lain: data.catatan_lain ?? "",
          ada_undangan: Boolean(data.ada_undangan || data.nomor_undangan || data.file_undangan),
          nomor_undangan: data.nomor_undangan ?? "",
          tanggal_surat: data.tanggal_surat ?? "",
        });
      }
      setDokumentasi((dokData ?? []) as Dokumentasi[]);
      setLoading(false);
    });
  }, [id]);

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

      const found = await findScheduleConflicts(supabase, user.id, startIso, endIso, id);
      if (active) setConflicts(found);
    }
    checkConflicts();
    return () => {
      active = false;
    };
  }, [form.tanggal_mulai, form.tanggal_selesai, id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const supabase = createClient();

    const { error: err } = await supabase
      .from("agenda")
      .update({
        judul: form.judul.trim(),
        kategori: form.kategori,
        status: form.status,
        tanggal_mulai: toIsoFromWibLocalInput(form.tanggal_mulai),
        tanggal_selesai: toIsoFromWibLocalInput(form.tanggal_selesai),
        lokasi: form.lokasi.trim() || null,
        deskripsi: isNotulenHtmlEmpty(form.deskripsi) ? null : sanitizeNotulenHtml(form.deskripsi),
        catatan_lain: form.catatan_lain.trim() || null,
        ada_undangan: form.ada_undangan,
        nomor_undangan: form.ada_undangan ? form.nomor_undangan.trim() || null : null,
        tanggal_surat: form.ada_undangan ? form.tanggal_surat || null : null,
      })
      .eq("id", id);
    setSaving(false);
    if (err) {
      if (/invalid input value for enum agenda_category/i.test(err.message)) {
        setError(
          `Kategori "${form.kategori}" belum aktif di database Supabase. Jalankan file supabase/sql/006_add_agenda_categories.sql di Supabase SQL Editor lalu coba simpan kembali.`
        );
      } else {
        setError(err.message);
      }
      return;
    }
    router.push(`/agenda/${id}`);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm("Hapus agenda ini beserta semua catatan dan implementasi kegiatannya?")) return;
    setDeleting(true);

    const supabase = createClient();
    await supabase.from("agenda").delete().eq("id", id);

    router.push("/agenda");
    router.refresh();
  }

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
      </div>
    );

  return (
    <div className="min-h-screen">
      <div className="page-header flex items-center gap-3">
        <Link href={`/agenda/${id}`} className="btn-ghost p-2 -ml-1">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="font-display font-bold text-base text-slate-800 flex-1">
          Edit Agenda
        </h1>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="btn-ghost text-red-500 text-xs font-semibold px-3 py-1.5"
        >
          {deleting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
        </button>
      </div>

      <form onSubmit={handleSave} className="mx-auto w-full max-w-5xl px-4 md:px-6 pt-4 md:pt-5 pb-8 space-y-4">
        {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3">{error}</div>}

        <div className="card space-y-4">
          <div>
            <label className="label">Apakah ada undangan?</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    ada_undangan: false,
                    nomor_undangan: "",
                    tanggal_surat: "",
                  }))
                }
                className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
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
                className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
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
          )}
          <div>
            <label className="label">Nama Kegiatan</label>
            <input
              type="text"
              className="input"
              value={form.judul}
              onChange={(e) => set("judul", e.target.value)}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Kategori</label>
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
              <label className="label">Mulai (WIB)</label>
              <input
                type="datetime-local"
                className="input"
                value={form.tanggal_mulai}
                onChange={(e) => set("tanggal_mulai", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Selesai (WIB)</label>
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
            <label className="label">Lokasi</label>
            <input
              type="text"
              className="input"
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

        <div className="card">
          <p className="section-title">Foto Kegiatan / Dokumentasi</p>
          <DokumentasiSection agendaId={id} dokumentasi={dokumentasi} />
        </div>

        <div className="flex md:justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full py-3.5 md:w-auto md:min-w-[240px]"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}

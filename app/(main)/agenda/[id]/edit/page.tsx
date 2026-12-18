"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { KATEGORI_OPTIONS, toIsoFromWibLocalInput, toWibLocalInput } from "@/lib/utils";
import type { KategoriAgenda } from "@/types";

const KATEGORI_OPTS: { value: KategoriAgenda; label: string }[] = KATEGORI_OPTIONS;

export default function EditAgendaPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    judul: "",
    kategori: "kegiatan_sekolah" as KategoriAgenda,
    tanggal_mulai: "",
    tanggal_selesai: "",
    lokasi: "",
    deskripsi: "",
  });

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("agenda")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data) {
          setForm({
            judul: data.judul,
            kategori: data.kategori,
            tanggal_mulai: toWibLocalInput(data.tanggal_mulai),
            tanggal_selesai: toWibLocalInput(data.tanggal_selesai),
            lokasi: data.lokasi ?? "",
            deskripsi: data.deskripsi ?? "",
          });
        }
        setLoading(false);
      });
  }, [id]);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const supabase = createClient();

    const { error: err } = await supabase
      .from("agenda")
      .update({
        judul: form.judul.trim(),
        kategori: form.kategori,
        tanggal_mulai: toIsoFromWibLocalInput(form.tanggal_mulai),
        tanggal_selesai: toIsoFromWibLocalInput(form.tanggal_selesai),
        lokasi: form.lokasi.trim() || null,
        deskripsi: form.deskripsi.trim() || null,
      })
      .eq("id", id);
    setSaving(false);
    if (err) {
      setError(err.message);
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
            <label className="label">Judul Kegiatan</label>
            <input
              type="text"
              className="input"
              value={form.judul}
              onChange={(e) => set("judul", e.target.value)}
              required
            />
          </div>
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
            <label className="label">Deskripsi</label>
            <textarea
              className="input min-h-[80px] resize-none"
              value={form.deskripsi}
              onChange={(e) => set("deskripsi", e.target.value)}
              rows={3}
            />
          </div>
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

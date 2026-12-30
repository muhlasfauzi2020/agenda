"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Plus, Check, Trash2, Loader2, AlertCircle, Camera, X } from "lucide-react";
import { formatTanggal, cn } from "@/lib/utils";
import { compressImageFile, compressionText, formatBytes } from "@/lib/upload-compression";
import type { TindakLanjut, StatusTindakLanjut } from "@/types";

export default function TindakLanjutSection({
  agendaId,
  items,
}: {
  agendaId: string;
  items: TindakLanjut[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [list, setList] = useState<TindakLanjut[]>(items);
  const [adding, setAdding] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const [deadline, setDeadline] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreviewUrl, setFotoPreviewUrl] = useState<string | null>(null);
  const [fotoNote, setFotoNote] = useState("");
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    setList(items);
  }, [items]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function updateFotoPreview(file: File | null) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    if (!file) {
      setFotoPreviewUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setFotoPreviewUrl(nextUrl);
  }

  async function handlePickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFotoNote("");
    setErrorMsg("");

    if (!picked) {
      setFotoFile(null);
      updateFotoPreview(null);
      return;
    }

    setProcessingPhoto(true);
    try {
      const compressed = await compressImageFile(picked, {
        maxWidth: 960,
        maxHeight: 960,
        quality: 0.72,
        minBytes: 30 * 1024,
        targetMaxBytes: 220 * 1024,
        outputType: "image/webp",
        forceOutputType: true,
      });
      setFotoFile(compressed.file);
      updateFotoPreview(compressed.file);
      setFotoNote(compressionText(compressed));
    } catch {
      setFotoFile(picked);
      updateFotoPreview(picked);
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handleAdd() {
    if (!deskripsi.trim() && !fotoFile) return;
    setLoading(true);
    setErrorMsg("");

    let fotoUrl: string | null = null;

    if (fotoFile) {
      const ext = fotoFile.name.split(".").pop()?.toLowerCase() || "webp";
      const safeExt = ext.replace(/[^a-z0-9]/g, "") || "webp";
      const uniqueId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : String(Date.now());
      const path = `${agendaId}/tindak-lanjut-${uniqueId}.${safeExt}`;

      const { data: uploaded, error: uploadErr } = await supabase.storage
        .from("dokumentasi")
        .upload(path, fotoFile, {
          cacheControl: "31536000",
          upsert: false,
          contentType: fotoFile.type || "image/webp",
        });

      if (uploadErr || !uploaded) {
        setErrorMsg("Gagal mengunggah foto tindak lanjut.");
        setLoading(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("dokumentasi")
        .getPublicUrl(uploaded.path);
      fotoUrl = urlData.publicUrl;
    }

    const payload: Record<string, unknown> = {
      agenda_id: agendaId,
      deskripsi: deskripsi.trim(),
      deadline: deadline || null,
      status: "pending",
    };
    if (fotoUrl) {
      payload.foto_url = fotoUrl;
    }

    const { data: inserted, error: insertErr } = await supabase
      .from("tindak_lanjut")
      .insert(payload)
      .select("id, agenda_id, deskripsi, deadline, status, foto_url")
      .single();
    setLoading(false);

    if (insertErr) {
      setErrorMsg(insertErr.message);
      return;
    }

    if (inserted) {
      setList((prev) =>
        prev.some((item) => item.id === inserted.id)
          ? prev
          : [...prev, inserted as TindakLanjut]
      );
    }

    setDeskripsi("");
    setDeadline("");
    setFotoFile(null);
    updateFotoPreview(null);
    setFotoNote("");
    if (photoInputRef.current) photoInputRef.current.value = "";
    setAdding(false);
    router.refresh();
  }

  async function toggleStatus(item: TindakLanjut) {
    setActionId(item.id);
    const next: StatusTindakLanjut = item.status === "done" ? "pending" : "done";
    await supabase.from("tindak_lanjut").update({ status: next }).eq("id", item.id);
    setList((prev) => prev.map((it) => (it.id === item.id ? { ...it, status: next } : it)));
    setActionId(null);
    router.refresh();
  }

  async function handleDelete(item: TindakLanjut) {
    setActionId(item.id);
    if (item.foto_url) {
      const path = item.foto_url.split("/dokumentasi/")[1];
      if (path) {
        await supabase.storage.from("dokumentasi").remove([path]);
      }
    }
    await supabase.from("tindak_lanjut").delete().eq("id", item.id);
    setList((prev) => prev.filter((it) => it.id !== item.id));
    setActionId(null);
    router.refresh();
  }

  return (
    <div className="space-y-2.5">
      {list.length === 0 && !adding && (
        <p className="text-sm text-slate-400 py-2">Belum ada tindak lanjut kegiatan</p>
      )}

      {list.map((item) => {
        const isOverdue =
          item.deadline && item.status === "pending" && new Date(item.deadline) < new Date();
        return (
          <div
            key={item.id}
            className={cn(
              "flex items-start gap-3 p-3 rounded-xl border",
              item.status === "done"
                ? "bg-primary-50 border-primary-100"
                : "bg-surface-50 border-surface-100"
            )}
          >
            <button
              type="button"
              onClick={() => toggleStatus(item)}
              disabled={actionId === item.id}
              className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all",
                item.status === "done"
                  ? "bg-primary-500 border-primary-500"
                  : "border-slate-300 hover:border-primary-400"
              )}
            >
              {actionId === item.id ? (
                <Loader2 className="w-3 h-3 animate-spin text-primary-500" />
              ) : (
                item.status === "done" && <Check className="w-3 h-3 text-white" />
              )}
            </button>

            <div className="flex-1 min-w-0 space-y-1.5">
              {item.deskripsi?.trim() && (
                <p
                  className={cn(
                    "text-sm leading-snug",
                    item.status === "done" ? "text-slate-500" : "text-slate-700"
                  )}
                >
                  {item.deskripsi}
                </p>
              )}

              {item.foto_url && (
                <a href={item.foto_url} download className="block w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.foto_url}
                    alt="Foto tindak lanjut"
                    loading="lazy"
                    decoding="async"
                    className="max-h-40 rounded-lg border border-surface-200 object-cover"
                  />
                </a>
              )}

              {item.deadline && (
                <div
                  className={cn(
                    "flex items-center gap-1 text-xs",
                    isOverdue ? "text-red-500" : "text-slate-400"
                  )}
                >
                  {isOverdue && <AlertCircle className="w-3 h-3" />}
                  {formatTanggal(item.deadline, "d MMM yyyy")}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleDelete(item)}
              disabled={actionId === item.id}
              className="text-slate-300 hover:text-red-400 transition-colors p-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {adding ? (
        <div className="border border-primary-200 rounded-xl p-3 space-y-2.5 bg-primary-50/50">
          <input
            type="text"
            className="input bg-white"
            placeholder="Teks tindak lanjut (opsional jika unggah foto)..."
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            autoFocus
          />

          <div>
            <input
              ref={photoInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={handlePickPhoto}
            />
            {fotoFile ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-primary-200 bg-white p-2 text-xs">
                {fotoPreviewUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={fotoPreviewUrl}
                    alt="Preview foto tindak lanjut"
                    className="h-14 w-14 flex-shrink-0 rounded-lg border border-surface-200 object-cover"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-primary-700 truncate">{fotoFile.name}</p>
                  <p className="text-slate-500">
                    {formatBytes(fotoFile.size)}
                    {fotoNote ? ` • ${fotoNote}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFotoFile(null);
                    updateFotoPreview(null);
                    setFotoNote("");
                    if (photoInputRef.current) photoInputRef.current.value = "";
                  }}
                  className="text-slate-400 hover:text-red-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={processingPhoto || loading}
                className="btn-secondary w-full text-xs py-2 bg-white"
              >
                {processingPhoto ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-primary-600" />
                )}
                {processingPhoto ? "Mengompres foto..." : "Tambah Foto (opsional)"}
              </button>
            )}
          </div>

          <div>
            <label className="label text-xs">Deadline (opsional)</label>
            <input
              type="date"
              className="input bg-white"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAdd}
              disabled={loading || processingPhoto || (!deskripsi.trim() && !fotoFile)}
              className="btn-primary flex-1 py-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Tambah
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setErrorMsg("");
              }}
              className="btn-secondary px-4 py-2"
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="btn-ghost text-primary-600 text-sm -ml-1 mt-1"
        >
          <Plus className="w-4 h-4" /> Tambah Tindak Lanjut
        </button>
      )}
    </div>
  );
}

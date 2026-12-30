"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Camera, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import type { Dokumentasi } from "@/types";
import { compressImageFile } from "@/lib/upload-compression";

export default function DokumentasiSection({
  agendaId,
  dokumentasi,
}: {
  agendaId: string;
  dokumentasi: Dokumentasi[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<Record<string, string>>({});
  const [items, setItems] = useState<Dokumentasi[]>(dokumentasi);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    setItems(dokumentasi);
  }, [dokumentasi]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    setUploading(true);
    setUploadError("");

    let hasFailed = false;

    try {
      for (let i = 0; i < files.length; i += 1) {
        const sourceFile = files[i];

        setUploadStatus(`Mengompres foto ${i + 1}/${files.length}...`);
        const compressed = await compressImageFile(sourceFile, {
          maxWidth: 960,
          maxHeight: 960,
          quality: 0.72,
          minBytes: 30 * 1024,
          targetMaxBytes: 220 * 1024,
          outputType: "image/webp",
          forceOutputType: true,
        });

        const uploadFile = compressed.file;
        const ext = uploadFile.name.split(".").pop()?.toLowerCase() || "webp";
        const safeExt = ext.replace(/[^a-z0-9]/g, "") || "webp";
        const uniqueId =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${i}`;
        const path = `${agendaId}/${uniqueId}.${safeExt}`;

        setUploadStatus(`Mengunggah foto ${i + 1}/${files.length}...`);
        const { data, error } = await supabase.storage
          .from("dokumentasi")
          .upload(path, uploadFile, {
            cacheControl: "31536000",
            upsert: false,
            contentType: uploadFile.type || "image/webp",
          });

        if (error || !data) {
          hasFailed = true;
          continue;
        }

        const { data: urlData } = supabase.storage
          .from("dokumentasi")
          .getPublicUrl(data.path);

        const { data: inserted, error: insertError } = await supabase
          .from("dokumentasi")
          .insert({ agenda_id: agendaId, file_url: urlData.publicUrl })
          .select("id, agenda_id, file_url")
          .single();

        if (insertError || !inserted) {
          hasFailed = true;
          continue;
        }

        const previewUrl = URL.createObjectURL(uploadFile);
        previewUrlsRef.current[inserted.id] = previewUrl;
        setPreviewUrls((prev) => ({ ...prev, [inserted.id]: previewUrl }));
        setItems((prev) =>
          prev.some((item) => item.id === inserted.id)
            ? prev
            : [...prev, inserted as Dokumentasi]
        );
      }

      if (hasFailed) {
        setUploadError("Sebagian foto gagal diunggah. Silakan coba lagi.");
      }
    } catch {
      setUploadError("Terjadi kendala saat mengunggah foto.");
    } finally {
      setUploading(false);
      setUploadStatus("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    }
  }

  async function handleDelete(dok: Dokumentasi) {
    setDeleting(dok.id);

    const url = new URL(dok.file_url);
    const path = url.pathname.split("/dokumentasi/")[1];

    if (path) await supabase.storage.from("dokumentasi").remove([path]);
    await supabase.from("dokumentasi").delete().eq("id", dok.id);

    const existingPreview = previewUrlsRef.current[dok.id];
    if (existingPreview) {
      URL.revokeObjectURL(existingPreview);
      delete previewUrlsRef.current[dok.id];
      setPreviewUrls((prev) => {
        const next = { ...prev };
        delete next[dok.id];
        return next;
      });
    }
    setItems((prev) => prev.filter((item) => item.id !== dok.id));

    setDeleting(null);
    router.refresh();
  }

  return (
    <div>
      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 mb-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((dok) => (
            <div
              key={dok.id}
              className="relative aspect-square rounded-xl overflow-hidden bg-surface-100 group"
            >
              <Image
                src={previewUrls[dok.id] ?? dok.file_url}
                alt="dokumentasi"
                fill
                unoptimized
                loading="lazy"
                className="object-cover"
                sizes="(max-width: 640px) 44vw, (max-width: 1024px) 28vw, 180px"
                quality={70}
              />
              <button
                onClick={() => handleDelete(dok)}
                disabled={deleting === dok.id}
                className="absolute top-1 right-1 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {deleting === dok.id ? (
                  <Loader2 className="w-3 h-3 text-white animate-spin" />
                ) : (
                  <Trash2 className="w-3 h-3 text-white" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {uploadError && (
        <p className="mb-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-600">
          {uploadError}
        </p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleUpload}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        className="btn-ghost text-primary-600 text-sm -ml-1"
      >
        {uploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Camera className="w-4 h-4" />
        )}
        {uploading ? uploadStatus || "Mengunggah..." : "Upload foto"}
      </button>
    </div>
  );
}

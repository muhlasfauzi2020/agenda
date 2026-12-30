import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { notFound, redirect } from "next/navigation";
import {
  formatNotulenRapat,
  formatTanggal,
  formatWaktu,
  KATEGORI_LABELS,
  STATUS_LABELS,
} from "@/lib/utils";
import type {
  Agenda,
  Catatan,
  Dokumentasi,
  KategoriAgenda,
  StatusAgenda,
  TindakLanjut,
} from "@/types";
import PrintActions from "@/components/agenda/PrintActions";
import AutoPrintTrigger from "@/components/agenda/AutoPrintTrigger";
import PrintSignatureBlock from "@/components/agenda/PrintSignatureBlock";

export const dynamic = "force-dynamic";

export default async function AgendaDetailPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ autoprint?: string; bagian?: string }>;
}) {
  const { id } = await params;
  const { autoprint, bagian } = await searchParams;
  const isCatatanMode = bagian === "catatan";

  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/auth/login");

  const [
    { data: agenda },
    { data: profile },
    { data: catatan },
    { data: tindakLanjut },
    { data: dokumentasi },
  ] = await Promise.all([
    supabase
      .from("agenda")
      .select(
        "id, judul, kategori, tanggal_mulai, tanggal_selesai, lokasi, status, deskripsi, catatan_lain, nomor_undangan, tanggal_surat"
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("users")
      .select("name, jabatan, nip, nama_sekolah")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("catatan")
      .select("id, ringkasan, poin_penting, keputusan")
      .eq("agenda_id", id)
      .maybeSingle(),
    supabase
      .from("tindak_lanjut")
      .select("id, deskripsi, disposisi_ke, deadline, status, foto_url")
      .eq("agenda_id", id)
      .order("created_at"),
    supabase
      .from("dokumentasi")
      .select("id, file_url")
      .eq("agenda_id", id)
      .order("created_at"),
  ]);

  if (!agenda) notFound();

  const ag = agenda as Agenda;
  const note = catatan as Catatan | null;
  const followUps = (tindakLanjut ?? []) as TindakLanjut[];
  const photos = (dokumentasi ?? []) as Dokumentasi[];

  const nama = profile?.name?.trim() || user.email?.split("@")[0] || "-";
  const jabatan = profile?.jabatan?.trim() || "Kepala Sekolah";
  const nip = profile?.nip?.trim() || "-";
  const sekolah = profile?.nama_sekolah?.trim() || "-";
  const signatureUrl = supabase.storage
    .from("undangan")
    .getPublicUrl(`${user.id}/profile-signature`).data.publicUrl;

  return (
    <div className="min-h-screen bg-surface-50 text-slate-900 print:bg-white">
      <AutoPrintTrigger enabled={autoprint === "1"} />

      <div className="print:hidden sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-surface-200 px-4 py-3">
        <div className="max-w-[210mm] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-slate-800">
              {isCatatanMode ? "Cetak Catatan & Tindak Lanjut" : "Cetak Notulen Rapat"}
            </p>
            <p className="text-xs text-slate-500">
              Siap cetak A4 (210 × 297 mm) atau simpan sebagai PDF
            </p>
          </div>
          <PrintActions />
        </div>
      </div>

      <main className="print-sheet mx-auto w-full max-w-[210mm] md:min-h-[297mm] md:my-6 bg-white md:border md:border-surface-200 md:rounded-xl md:shadow-card px-5 py-6 md:p-[12mm] print:max-w-none print:min-h-0 print:m-0 print:p-0 print:border-0 print:rounded-none print:shadow-none space-y-5">
        <header className="text-center border-b-2 border-slate-900 pb-3">
          <h1 className="font-display text-lg font-bold tracking-wide uppercase">
            {isCatatanMode ? "CATATAN SETELAH KEGIATAN & TINDAK LANJUT" : "NOTULEN RAPAT / KEGIATAN"}
          </h1>
          {sekolah !== "-" && (
            <p className="text-xs font-semibold uppercase text-slate-700 mt-0.5">
              {sekolah}
            </p>
          )}
        </header>

        <section className="text-xs space-y-1.5">
          <div className="print-identity-row">
            <span className="font-semibold">Nama Kegiatan</span>
            <span>:</span>
            <span className="font-semibold">{ag.judul}</span>
          </div>
          <div className="print-identity-row">
            <span className="font-semibold">Kategori / Status</span>
            <span>:</span>
            <span>
              {KATEGORI_LABELS[ag.kategori as KategoriAgenda]} •{" "}
              {STATUS_LABELS[ag.status as StatusAgenda]}
            </span>
          </div>
          <div className="print-identity-row">
            <span className="font-semibold">Hari / Tanggal</span>
            <span>:</span>
            <span>{formatTanggal(ag.tanggal_mulai)}</span>
          </div>
          <div className="print-identity-row">
            <span className="font-semibold">Waktu</span>
            <span>:</span>
            <span>
              {formatWaktu(ag.tanggal_mulai)} – {formatWaktu(ag.tanggal_selesai)} WIB
            </span>
          </div>
          <div className="print-identity-row">
            <span className="font-semibold">Tempat</span>
            <span>:</span>
            <span>{ag.lokasi || "-"}</span>
          </div>
          {ag.nomor_undangan && (
            <div className="print-identity-row">
              <span className="font-semibold">Nomor Surat</span>
              <span>:</span>
              <span>{ag.nomor_undangan}</span>
            </div>
          )}
          {ag.tanggal_surat && (
            <div className="print-identity-row">
              <span className="font-semibold">Tanggal Surat</span>
              <span>:</span>
              <span>{formatTanggal(ag.tanggal_surat, "d MMMM yyyy")}</span>
            </div>
          )}
          <div className="print-identity-row">
            <span className="font-semibold">Penanggung Jawab</span>
            <span>:</span>
            <span>
              {nama} ({jabatan})
            </span>
          </div>
          <div className="print-identity-row">
            <span className="font-semibold">NIP</span>
            <span>:</span>
            <span>{nip}</span>
          </div>
        </section>

        {ag.deskripsi && (
          <section className="space-y-1">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Notulen Rapat
            </h2>
            <p className="text-xs leading-relaxed border border-slate-300 rounded p-2.5 whitespace-pre-line">
              {formatNotulenRapat(ag.deskripsi)}
            </p>
          </section>
        )}

        {ag.catatan_lain && (
          <section className="space-y-1">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Catatan Tambahan Kegiatan
            </h2>
            <p className="text-xs leading-relaxed border border-slate-300 rounded p-2.5 whitespace-pre-line">
              {ag.catatan_lain}
            </p>
          </section>
        )}

        {isCatatanMode && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Catatan Setelah Kegiatan
            </h2>
            <div className="border border-slate-300 rounded p-3 text-xs space-y-2.5">
              <div>
                <p className="font-semibold text-slate-800">Ringkasan:</p>
                <p className="whitespace-pre-line text-slate-700 mt-0.5">
                  {note?.ringkasan?.trim() || "-"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">Poin Penting:</p>
                <p className="whitespace-pre-line text-slate-700 mt-0.5">
                  {note?.poin_penting?.trim() || "-"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">Rencana Tindak Lanjut:</p>
                <p className="whitespace-pre-line text-slate-700 mt-0.5">
                  {note?.keputusan?.trim() || "-"}
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Tindak Lanjut Kegiatan
          </h2>
          {followUps.length === 0 ? (
            <p className="text-xs text-slate-500 italic">Belum ada item tindak lanjut.</p>
          ) : (
            <table className="concept-print-table text-xs">
              <thead>
                <tr>
                  <th className="w-10">No</th>
                  <th>Uraian Tindak Lanjut</th>
                  <th className="w-32">Disposisi</th>
                  <th className="w-28">Tenggat</th>
                  <th className="w-24">Status</th>
                </tr>
              </thead>
              <tbody>
                {followUps.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="text-center">{idx + 1}</td>
                    <td className="space-y-1.5">
                      {item.deskripsi?.trim() ? <p>{item.deskripsi}</p> : null}
                      {item.foto_url && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.foto_url}
                          alt="Foto tindak lanjut"
                          className="max-h-28 rounded border border-slate-300 object-cover"
                        />
                      )}
                      {!item.deskripsi?.trim() && !item.foto_url && <span>-</span>}
                    </td>
                    <td>{item.disposisi_ke?.trim() || "-"}</td>
                    <td>{item.deadline ? formatTanggal(item.deadline, "d MMM yyyy") : "-"}</td>
                    <td className="text-center">
                      {item.status === "done" ? "Selesai" : "Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {photos.length > 0 && (
          <section className="space-y-2 break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Dokumentasi Kegiatan
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 print:grid-cols-3 gap-3">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="border border-slate-300 rounded p-1.5 break-inside-avoid"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.file_url}
                    alt={`Dokumentasi ${index + 1}`}
                    loading="eager"
                    className="w-full h-36 object-cover rounded"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        <PrintSignatureBlock
          nama={nama}
          jabatan={jabatan}
          nip={nip}
          tanggalCetak={formatTanggal(new Date().toISOString(), "d MMMM yyyy")}
          signatureUrl={signatureUrl}
        />
      </main>
    </div>
  );
}

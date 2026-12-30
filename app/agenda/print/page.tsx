import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import {
  formatTanggal,
  formatWaktu,
  KATEGORI_LABELS,
  STATUS_LABELS,
} from "@/lib/utils";
import type { Agenda, Dokumentasi, KategoriAgenda, StatusAgenda } from "@/types";
import PrintActions from "@/components/agenda/PrintActions";
import AutoPrintTrigger from "@/components/agenda/AutoPrintTrigger";
import PrintSignatureBlock from "@/components/agenda/PrintSignatureBlock";

import { startOfMonth, endOfMonth, format, formatISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export const dynamic = "force-dynamic";

type SortAgenda = "tanggal_desc" | "tanggal_asc" | "status";
type SearchParams = {
  kategori?: string;
  status?: string;
  q?: string;
  sort?: SortAgenda;
  bulan?: string;
  autoprint?: string;
};

type UserPrintProfile = {
  name: string | null;
  jabatan: string | null;
  nip: string | null;
  nama_sekolah: string | null;
};

export default async function AgendaPrintPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/auth/login");

  const params = await searchParams;
  const { kategori, status, q, bulan, autoprint } = params;
  const sort: SortAgenda = params.sort ?? "tanggal_desc";

  let bulanLabel: string | null = null;
  let query = supabase
    .from("agenda")
    .select(
      "id, judul, kategori, tanggal_mulai, tanggal_selesai, lokasi, status, deskripsi, catatan_lain, ada_undangan, nomor_undangan, tanggal_surat"
    )
    .eq("user_id", user.id)
    .limit(500);

  if (bulan && /^\d{4}-\d{2}$/.test(bulan)) {
    const [year, month] = bulan.split("-").map(Number);
    if (month >= 1 && month <= 12) {
      const monthDate = new Date(year, month - 1, 1);
      bulanLabel = format(monthDate, "MMMM yyyy", { locale: idLocale });
      query = query
        .gte("tanggal_mulai", formatISO(startOfMonth(monthDate)))
        .lte("tanggal_mulai", formatISO(endOfMonth(monthDate)));
    }
  }

  if (kategori && kategori !== "semua") query = query.eq("kategori", kategori);
  if (status && status !== "semua") query = query.eq("status", status);
  if (q) query = query.ilike("judul", `%${q}%`);

  if (sort === "tanggal_asc") {
    query = query.order("tanggal_mulai", { ascending: true });
  } else if (sort === "status") {
    query = query
      .order("status", { ascending: true })
      .order("tanggal_mulai", { ascending: false });
  } else {
    query = query.order("tanggal_mulai", { ascending: false });
  }

  const [{ data: agendaData }, { data: profileData }] = await Promise.all([
    query,
    supabase
      .from("users")
      .select("name, jabatan, nip, nama_sekolah")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const list = (agendaData ?? []) as Agenda[];
  const profile = (profileData ?? null) as UserPrintProfile | null;

  const agendaIds = list.map((item) => item.id);
  const fotosByAgenda = new Map<string, Dokumentasi[]>();
  if (agendaIds.length > 0) {
    const { data: dokData } = await supabase
      .from("dokumentasi")
      .select("id, agenda_id, file_url")
      .in("agenda_id", agendaIds)
      .order("created_at");
    for (const dok of (dokData ?? []) as Dokumentasi[]) {
      const existing = fotosByAgenda.get(dok.agenda_id) ?? [];
      existing.push(dok);
      fotosByAgenda.set(dok.agenda_id, existing);
    }
  }
  const agendaWithPhotos = list.filter((item) => (fotosByAgenda.get(item.id)?.length ?? 0) > 0);

  const generatedAt = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date());

  const namaLengkap = profile?.name?.trim() || user.email?.split("@")[0] || "Kepala Sekolah";
  const jabatan = profile?.jabatan?.trim() || "Kepala Sekolah";
  const nip = profile?.nip?.trim() || "-";
  const namaSekolah = profile?.nama_sekolah?.trim() || "-";
  const signatureUrl = supabase.storage
    .from("undangan")
    .getPublicUrl(`${user.id}/profile-signature`).data.publicUrl;

  const fillerRows = list.length > 0 ? 2 : 4;

  return (
    <div className="min-h-screen bg-surface-50 print:bg-white">
      <AutoPrintTrigger enabled={autoprint === "1"} />

      <div className="print:hidden sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-surface-200 px-4 py-3">
        <div className="max-w-[210mm] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-slate-800">
              Cetak Rekap Agenda
            </p>
            <p className="text-xs text-slate-500">
              Siap cetak A4 (210 × 297 mm) atau simpan sebagai PDF
            </p>
          </div>
          <PrintActions />
        </div>
      </div>

      <main className="mx-auto w-full max-w-[210mm] px-4 py-4 md:px-0 md:py-6 print:max-w-none print:px-0 print:py-0">
        <section className="print-sheet md:min-h-[297mm] bg-white border border-surface-200 rounded-xl p-5 md:p-[12mm] shadow-card print:min-h-0 print:border-0 print:rounded-none print:p-0 print:shadow-none">
          <header className="mb-4 print:mb-3">
            <p className="text-xl md:text-2xl leading-tight text-slate-900">Agenda Kegiatan</p>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight uppercase text-slate-950 leading-tight">
              {jabatan}
            </h1>
            <p className="mt-1 text-sm md:text-base text-slate-500">Dicetak: {generatedAt}</p>
          </header>

          <div className="space-y-1 mb-3 md:mb-4 text-sm md:text-base text-slate-900 leading-snug">
            <div className="print-identity-row">
              <span>Nama Lengkap</span>
              <span>:</span>
              <span>{namaLengkap}</span>
            </div>
            <div className="print-identity-row">
              <span>NIP</span>
              <span>:</span>
              <span>{nip}</span>
            </div>
            <div className="print-identity-row">
              <span>Sekolah</span>
              <span>:</span>
              <span>{namaSekolah}</span>
            </div>
            {bulanLabel && (
              <div className="print-identity-row">
                <span>Bulan</span>
                <span>:</span>
                <span className="capitalize font-semibold">{bulanLabel}</span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="concept-print-table min-w-full text-xs md:text-sm">
              <colgroup>
                <col style={{ width: "5%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "20%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Kategori</th>
                  <th>Kegiatan</th>
                  <th>Tanggal</th>
                  <th>Waktu</th>
                  <th>Lokasi</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-slate-500">
                      Belum ada data agenda.
                    </td>
                  </tr>
                ) : (
                  list.map((item, index) => (
                    <tr key={item.id}>
                      <td className="text-center">{index + 1}</td>
                      <td>{KATEGORI_LABELS[item.kategori as KategoriAgenda]}</td>
                      <td>{item.judul}</td>
                      <td>{formatTanggal(item.tanggal_mulai, "EEEE, d MMMM yyyy")}</td>
                      <td>{`${formatWaktu(item.tanggal_mulai).replace(":", ".")} WIB`}</td>
                      <td>{item.lokasi || "-"}</td>
                      <td>{STATUS_LABELS[item.status as StatusAgenda]}</td>
                    </tr>
                  ))
                )}

                {list.length > 0 && (
                  <tr>
                    <td className="text-center">dst</td>
                    <td />
                    <td />
                    <td />
                    <td />
                    <td />
                    <td />
                  </tr>
                )}

                {Array.from({ length: fillerRows }).map((_, idx) => (
                  <tr key={`filler-${idx}`}>
                    <td>&nbsp;</td>
                    <td />
                    <td />
                    <td />
                    <td />
                    <td />
                    <td />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {agendaWithPhotos.length > 0 && (
            <div className="mt-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 border-b border-slate-300 pb-1">
                Dokumentasi Foto Kegiatan
              </h2>
              {agendaWithPhotos.map((item) => {
                const itemPhotos = fotosByAgenda.get(item.id) ?? [];
                return (
                  <div key={item.id} className="space-y-2 break-inside-avoid">
                    <p className="text-xs font-semibold text-slate-800">
                      {item.judul}{" "}
                      <span className="font-normal text-slate-500">
                        ({formatTanggal(item.tanggal_mulai, "d MMM yyyy")})
                      </span>
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 print:grid-cols-3 gap-2.5">
                      {itemPhotos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="border border-slate-300 rounded p-1 break-inside-avoid"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.file_url}
                            alt={`Dokumentasi ${item.judul} ${idx + 1}`}
                            loading="eager"
                            className="w-full h-36 object-cover rounded"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <PrintSignatureBlock
            nama={namaLengkap}
            jabatan={jabatan}
            nip={nip}
            tanggalCetak={formatTanggal(new Date().toISOString(), "d MMMM yyyy")}
            signatureUrl={signatureUrl}
          />
        </section>
      </main>
    </div>
  );
}

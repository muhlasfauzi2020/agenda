import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import {
  formatNotulenRapat,
  formatTanggal,
  formatWaktu,
  KATEGORI_COLORS,
  KATEGORI_LABELS,
} from "@/lib/utils";
import { isHtmlNotulen, notulenToDisplayHtml } from "@/lib/rich-text";
import { ArrowLeft, MapPin, Clock, CalendarDays, Paperclip, Printer } from "lucide-react";
import type {
  Agenda,
  Catatan,
  TindakLanjut,
  Dokumentasi,
  KategoriAgenda,
} from "@/types";
import AgendaStatusButton from "@/components/agenda/AgendaStatusButton";
import CatatanSection from "@/components/agenda/CatatanSection";
import TindakLanjutSection from "@/components/agenda/TindakLanjutSection";
import DokumentasiSection from "@/components/agenda/DokumentasiSection";
import AgendaDeleteButton from "@/components/agenda/AgendaDeleteButton";

export const dynamic = "force-dynamic";

export default async function AgendaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/auth/login");

  const [
    { data: agenda },
    { data: catatan },
    { data: tindakLanjut },
    { data: dokumentasi },
  ] = await Promise.all([
    supabase
      .from("agenda")
      .select(
        "id, user_id, judul, kategori, tanggal_mulai, tanggal_selesai, lokasi, deskripsi, catatan_lain, ada_undangan, nomor_undangan, tanggal_surat, file_undangan, status"
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("catatan")
      .select("id, agenda_id, ringkasan, poin_penting, keputusan")
      .eq("agenda_id", id)
      .maybeSingle(),
    supabase
      .from("tindak_lanjut")
      .select("id, agenda_id, deskripsi, deadline, status, foto_url")
      .eq("agenda_id", id)
      .order("created_at"),
    supabase
      .from("dokumentasi")
      .select("id, agenda_id, file_url, caption")
      .eq("agenda_id", id)
      .order("created_at"),
  ]);
  if (!agenda) notFound();

  const ag = agenda as Agenda;
  const isInvitationPdf = Boolean(ag.file_undangan?.toLowerCase().split("?")[0].endsWith(".pdf"));
  const isInvitationImage = Boolean(
    ag.file_undangan?.toLowerCase().split("?")[0].match(/\.(jpg|jpeg|png|webp|gif)$/)
  );

  return (
    <div className="min-h-screen pb-8">
      <div className="page-header flex items-center gap-3">
        <Link href="/agenda" className="btn-ghost p-2 -ml-1">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="font-display font-bold text-base text-slate-800 flex-1 truncate">
          Detail Agenda
        </h1>
        <div className="flex items-center gap-1">
          <Link
            href={`/agenda/${id}/print?autoprint=1`}
            className="btn-ghost text-slate-600 text-xs font-semibold px-2.5 py-1.5 inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cetak Notulen</span>
          </Link>
          <Link
            href={`/agenda/${id}/edit`}
            className="btn-ghost text-primary-600 text-xs font-semibold px-3 py-1.5"
          >
            Edit
          </Link>
          <AgendaDeleteButton agendaId={id} />
        </div>
      </div>

      <div className="px-4 md:px-6 pt-4 md:pt-5">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="space-y-4">
            <div className="card space-y-4 animate-slide-up">
              <div>
                <span
                  className={`badge mb-2 ${KATEGORI_COLORS[ag.kategori as KategoriAgenda]}`}
                >
                  {KATEGORI_LABELS[ag.kategori as KategoriAgenda]}
                </span>
                <h2 className="font-display font-bold text-xl text-slate-800 leading-tight">
                  {ag.judul}
                </h2>
              </div>

              <div className="space-y-2.5">
                <InfoRow
                  icon={<CalendarDays className="w-4 h-4 text-primary-500" />}
                  label={formatTanggal(ag.tanggal_mulai)}
                />
                <InfoRow
                  icon={<Clock className="w-4 h-4 text-primary-500" />}
                  label={`${formatWaktu(ag.tanggal_mulai)} - ${formatWaktu(
                    ag.tanggal_selesai
                  )}`}
                />
                {ag.lokasi && (
                  <InfoRow
                    icon={<MapPin className="w-4 h-4 text-primary-500" />}
                    label={ag.lokasi}
                  />
                )}
              </div>

              {ag.deskripsi && (
                <div className="pt-2 border-t border-surface-100">
                  <p className="text-xs font-semibold text-slate-500 mb-1">Notulen Rapat</p>
                  {isHtmlNotulen(ag.deskripsi) ? (
                    <div
                      className="notulen-content text-sm text-slate-700 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: notulenToDisplayHtml(ag.deskripsi) }}
                    />
                  ) : (
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {formatNotulenRapat(ag.deskripsi)}
                    </p>
                  )}
                </div>
              )}

              {ag.catatan_lain && (
                <div className="pt-2 border-t border-surface-100">
                  <p className="text-xs font-semibold text-slate-500 mb-1">
                    Catatan Tambahan Kegiatan
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {ag.catatan_lain}
                  </p>
                </div>
              )}

              {(ag.ada_undangan || ag.nomor_undangan || ag.tanggal_surat || ag.file_undangan) && (
                <div className="pt-3 border-t border-surface-100 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Undangan</p>
                      {ag.nomor_undangan && (
                        <p className="text-xs text-slate-700 mt-0.5">
                          Nomor Surat: <span className="font-semibold">{ag.nomor_undangan}</span>
                        </p>
                      )}
                      {ag.tanggal_surat && (
                        <p className="text-xs text-slate-700 mt-0.5">
                          Tanggal Surat:{" "}
                          <span className="font-semibold">
                            {formatTanggal(ag.tanggal_surat, "d MMMM yyyy")}
                          </span>
                        </p>
                      )}
                    </div>
                    {ag.file_undangan && (
                      <a
                        href={ag.file_undangan}
                        download
                        className="inline-flex items-center gap-1.5 text-xs text-primary-600 font-semibold hover:underline"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        Buka / Unduh File
                      </a>
                    )}
                  </div>

                  {ag.file_undangan && isInvitationImage && (
                    <a href={ag.file_undangan} download className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ag.file_undangan}
                        alt="Preview Undangan"
                        loading="lazy"
                        decoding="async"
                        className="w-full max-h-80 object-contain rounded-xl border border-surface-200 bg-surface-50"
                      />
                    </a>
                  )}

                  {ag.file_undangan && isInvitationPdf && (
                    <iframe
                      src={ag.file_undangan}
                      title="Preview Undangan PDF"
                      className="w-full h-80 rounded-xl border border-surface-200 bg-surface-50"
                    />
                  )}
                </div>
              )}
            </div>

            <div className="card animate-slide-up animate-stagger-1">
              <p className="section-title">Pelaksanaan</p>
              <AgendaStatusButton agendaId={ag.id} currentStatus={ag.status} />
            </div>

            <div className="card animate-slide-up animate-stagger-2">
              <p className="section-title">Dokumentasi</p>
              <DokumentasiSection
                agendaId={ag.id}
                dokumentasi={(dokumentasi ?? []) as Dokumentasi[]}
              />
            </div>
          </div>

          <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <div className="card animate-slide-up animate-stagger-3">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="section-title mb-0">Catatan Kegiatan</p>
                <Link
                  href={`/agenda/${id}/print?bagian=catatan&autoprint=1`}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 hover:underline"
                >
                  <Printer className="w-3 h-3" />
                  Cetak Catatan
                </Link>
              </div>
              <CatatanSection agendaId={ag.id} catatan={catatan as Catatan | null} />
            </div>

            <div className="card animate-slide-up animate-stagger-4">
              <p className="section-title">Rencana Tindak Lanjut</p>
              <TindakLanjutSection
                agendaId={ag.id}
                items={(tindakLanjut ?? []) as TindakLanjut[]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      {icon}
      <span className="text-sm text-slate-700">{label}</span>
    </div>
  );
}

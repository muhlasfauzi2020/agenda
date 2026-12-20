import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import {
  formatTanggal,
  formatWaktu,
  getGreeting,
  getWibRangeAnchors,
  KATEGORI_COLORS,
  KATEGORI_LABELS,
} from "@/lib/utils";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  MapPin,
  AlertCircle,
  ChevronRight,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";
import type { Agenda, KategoriAgenda } from "@/types";
import ReminderCard from "@/components/dashboard/ReminderCard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/auth/login");

  const now = new Date();
  const {
    dayStartIso: awalHari,
    dayEndIso: akhirHari,
    weekStartIso: awalMinggu,
    weekEndIso: akhirMinggu,
    monthStartIso: awalBulan,
    monthEndIso: akhirBulan,
  } = getWibRangeAnchors(now);
  const sekarangIso = now.toISOString();
  const tigaHariIso = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();

  const rangeStart = awalMinggu < awalBulan ? awalMinggu : awalBulan;
  const rangeEnd = akhirMinggu > akhirBulan ? akhirMinggu : akhirBulan;

  const [
    profileResult,
    agendaRangeResult,
    tlBelumSelesaiResult,
    tlDekatResult,
  ] = await Promise.all([
    supabase
      .from("users")
      .select("name")
      .eq("id", user.id)
      .single(),
    supabase
      .from("agenda")
      .select("id, judul, kategori, tanggal_mulai, tanggal_selesai, lokasi, status")
      .eq("user_id", user.id)
      .gte("tanggal_mulai", rangeStart)
      .lte("tanggal_mulai", rangeEnd)
      .order("tanggal_mulai"),
    supabase
      .from("tindak_lanjut")
      .select("id, deskripsi, deadline, agenda(judul)")
      .eq("status", "pending")
      .lt("deadline", sekarangIso)
      .order("deadline")
      .limit(20),
    supabase
      .from("tindak_lanjut")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .gte("deadline", sekarangIso)
      .lte("deadline", tigaHariIso),
  ]);

  const profile = profileResult.data;
  const allRangeAgendas = (agendaRangeResult.data ?? []) as Agenda[];
  const agendaHariIni = allRangeAgendas.filter(
    (item) => item.tanggal_mulai >= awalHari && item.tanggal_mulai <= akhirHari
  );
  const agendaMingguIni = allRangeAgendas.filter(
    (item) => item.tanggal_mulai >= awalMinggu && item.tanggal_mulai <= akhirMinggu
  );
  const agendaBulanIni = allRangeAgendas.filter(
    (item) => item.tanggal_mulai >= awalBulan && item.tanggal_mulai <= akhirBulan
  );
  const totalMinggu = agendaMingguIni.length;
  const totalBulan = agendaBulanIni.length;
  const selesaiBulan = agendaBulanIni.filter((item) => item.status === "completed").length;
  const tlBelumSelesai = tlBelumSelesaiResult.data ?? [];
  const tlDekatCount = tlDekatResult.count ?? 0;
  const plannedToday = agendaHariIni.filter((item) => item.status === "planned");

  const name = profile?.name || user.email?.split("@")[0] || "Kepala Sekolah";
  const greeting = getGreeting();
  const progresBulan = totalBulan > 0 ? Math.round((selesaiBulan / totalBulan) * 100) : 0;

  return (
    <div className="min-h-screen pb-6">
      <div className="bg-gradient-to-br from-primary-600 to-primary-500 px-5 pt-5 pb-6 relative overflow-hidden md:rounded-2xl md:px-7 md:pt-6 md:pb-7">
        <div className="absolute top-0 right-0 w-36 h-36 bg-white/5 rounded-full -translate-y-12 translate-x-12" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
        <p className="text-primary-100 text-xs sm:text-sm font-medium">{greeting},</p>
        <h1 className="text-white font-display text-xl sm:text-2xl font-bold mt-0.5 leading-tight">
          {name}
        </h1>
        <p className="text-primary-100 text-xs mt-1">
          {formatTanggal(now.toISOString(), "EEEE, d MMMM yyyy")}
        </p>
      </div>

      <div className="px-4 md:px-6 mt-4 space-y-4">
        <div className="grid grid-cols-3 gap-3 md:gap-4 animate-slide-up">
          <StatCard
            label="Hari ini"
            value={agendaHariIni?.length ?? 0}
            sub="kegiatan"
            color="bg-white"
          />
          <StatCard
            label="Minggu ini"
            value={totalMinggu ?? 0}
            sub="kegiatan"
            color="bg-white"
          />
          <StatCard
            label="Bulan ini"
            value={totalBulan ?? 0}
            sub={`${selesaiBulan ?? 0} selesai`}
            color="bg-white"
          />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
          <div className="space-y-5">
            <AgendaSection
              title="Agenda Hari Ini"
              emptyTitle="Tidak ada agenda hari ini"
              emptySubtitle="Nikmati hari Anda."
              items={agendaHariIni}
              showDate={false}
            />

            <AgendaSection
              title="Agenda Minggu Ini"
              emptyTitle="Belum ada agenda minggu ini"
              emptySubtitle="Tambahkan jadwal baru dari tombol +."
              items={agendaMingguIni.slice(0, 6)}
              showDate
            />

            <AgendaSection
              title="Agenda Bulan Ini"
              emptyTitle="Belum ada agenda bulan ini"
              emptySubtitle="Tambahkan jadwal baru dari tombol +."
              items={agendaBulanIni.slice(0, 8)}
              showDate
            />
          </div>

          <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <ReminderCard
              plannedTodayCount={plannedToday.length}
              upcomingFollowUpsCount={tlDekatCount}
              nextAgendaTitle={plannedToday[0]?.judul}
            />

            {tlBelumSelesai && tlBelumSelesai.length > 0 && (
              <div className="bg-accent-50 border border-accent-200 rounded-2xl p-4 flex gap-3 animate-slide-up animate-stagger-1">
                <AlertCircle className="w-5 h-5 text-accent-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-accent-800">
                    {tlBelumSelesai.length} implementasi kegiatan terlambat
                  </p>
                  <p className="text-xs text-accent-600 mt-0.5 truncate">
                    {(tlBelumSelesai[0] as { agenda?: { judul?: string } }).agenda?.judul}
                    {tlBelumSelesai.length > 1 &&
                      ` +${tlBelumSelesai.length - 1} lainnya`}
                  </p>
                </div>
              </div>
            )}

            {(totalBulan ?? 0) > 0 && (
              <div className="card animate-slide-up animate-stagger-3">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-4 h-4 text-primary-500" />
                  <p className="text-sm font-semibold text-slate-700">Progres Bulan Ini</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-surface-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-2 bg-primary-500 rounded-full transition-all duration-700"
                      style={{ width: `${progresBulan}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-primary-600 tabular-nums">
                    {progresBulan}%
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">
                  {selesaiBulan} dari {totalBulan} kegiatan selesai
                </p>
              </div>
            )}

            <div className="card animate-slide-up animate-stagger-4">
              <p className="section-title">Ringkasan Cepat</p>
              <div className="space-y-3">
                <MiniRow label="Agenda minggu ini" value={`${totalMinggu ?? 0} kegiatan`} />
                <MiniRow label="Agenda bulan ini" value={`${totalBulan ?? 0} kegiatan`} />
                <MiniRow label="Selesai bulan ini" value={`${selesaiBulan ?? 0} kegiatan`} />
                <MiniRow
                  label="Implementasi kegiatan pending"
                  value={`${tlBelumSelesai?.length ?? 0} item terlambat`}
                  danger={(tlBelumSelesai?.length ?? 0) > 0}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: number;
  sub: string;
  color: string;
}) {
  return (
    <div className={`${color} rounded-2xl shadow-card p-3 md:p-4 text-center`}>
      <p className="text-2xl font-display font-bold text-primary-600">{value}</p>
      <p className="text-[11px] font-semibold text-slate-700 leading-tight mt-0.5">
        {label}
      </p>
      <p className="text-[10px] text-slate-400 mt-0.5">{sub}</p>
    </div>
  );
}

function MiniRow({
  label,
  value,
  danger,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-xs font-semibold ${danger ? "text-red-500" : "text-slate-700"}`}>
        {value}
      </span>
    </div>
  );
}

function AgendaSection({
  title,
  emptyTitle,
  emptySubtitle,
  items,
  showDate,
}: {
  title: string;
  emptyTitle: string;
  emptySubtitle: string;
  items: Agenda[];
  showDate: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <p className="section-title mb-0">{title}</p>
        <Link
          href="/agenda"
          className="text-xs text-primary-600 font-semibold flex items-center gap-0.5"
        >
          Lihat semua <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="card text-center py-6">
          <CalendarDays className="w-8 h-8 text-surface-300 mx-auto mb-1.5" />
          <p className="text-sm text-slate-500 font-medium">{emptyTitle}</p>
          <p className="text-xs text-slate-400 mt-0.5">{emptySubtitle}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <AgendaCard key={item.id} agenda={item} showDate={showDate} />
          ))}
        </div>
      )}
    </div>
  );
}

function AgendaCard({ agenda, showDate }: { agenda: Agenda; showDate?: boolean }) {
  return (
    <Link
      href={`/agenda/${agenda.id}`}
      className="card flex gap-3 items-start active:scale-[0.98] transition-transform"
    >
      <div
        className={`w-1 self-stretch rounded-full flex-shrink-0 ${
          agenda.status === "completed" ? "bg-primary-400" : "bg-slate-200"
        }`}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-slate-800 line-clamp-1">{agenda.judul}</p>
          {agenda.status === "completed" && (
            <CheckCircle2 className="w-4 h-4 text-primary-500 flex-shrink-0 mt-0.5" />
          )}
        </div>
        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          {showDate && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <CalendarDays className="w-3 h-3" />
              {formatTanggal(agenda.tanggal_mulai, "EEE, d MMM")}
            </span>
          )}
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="w-3 h-3" />
            {formatWaktu(agenda.tanggal_mulai)}
          </span>
          {agenda.lokasi && (
            <span className="flex items-center gap-1 text-xs text-slate-500 truncate max-w-[120px]">
              <MapPin className="w-3 h-3 flex-shrink-0" />
              {agenda.lokasi}
            </span>
          )}
          <span
            className={`badge text-[10px] ${
              KATEGORI_COLORS[agenda.kategori as KategoriAgenda]
            }`}
          >
            {KATEGORI_LABELS[agenda.kategori as KategoriAgenda]}
          </span>
        </div>
      </div>
    </Link>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ChevronRight,
  Printer,
} from "lucide-react";
import {
  cn,
  formatTanggal,
  KATEGORI_COLORS,
  KATEGORI_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from "@/lib/utils";
import type { Agenda, KategoriAgenda, StatusAgenda } from "@/types";

type Filter = "hari" | "minggu" | "bulan" | "tahun";

interface RekapClientProps {
  filter: Filter;
  selectedMonth: string;
  selectedMonthLabel: string;
  total: number;
  selesai: number;
  belum: number;
  perKategori: Array<{
    key: KategoriAgenda;
    name: string;
    total: number;
    selesai: number;
  }>;
  agendaList: Agenda[];
}

const FILTERS: Array<{ label: string; value: Filter }> = [
  { label: "Hari", value: "hari" },
  { label: "Minggu", value: "minggu" },
  { label: "Bulan", value: "bulan" },
  { label: "Tahun", value: "tahun" },
];

export default function RekapClient({
  filter,
  selectedMonth,
  selectedMonthLabel,
  total,
  selesai,
  belum,
  perKategori,
  agendaList,
}: RekapClientProps) {
  const router = useRouter();
  const sp = useSearchParams();

  function updateFilter(nextFilter: Filter) {
    const params = new URLSearchParams(sp.toString());
    params.set("filter", nextFilter);
    if (nextFilter !== "bulan") {
      params.delete("bulan");
    }
    router.push(`/rekap?${params.toString()}`);
  }

  function updateMonth(nextMonth: string) {
    const params = new URLSearchParams(sp.toString());
    params.set("filter", "bulan");
    if (nextMonth) params.set("bulan", nextMonth);
    else params.delete("bulan");
    router.push(`/rekap?${params.toString()}`);
  }

  const persenSelesai = total > 0 ? Math.round((selesai / total) * 100) : 0;
  const printHref =
    filter === "bulan"
      ? `/agenda/print?bulan=${encodeURIComponent(selectedMonth)}&autoprint=1`
      : "/agenda/print?autoprint=1";

  return (
    <div className="px-4 md:px-6 pt-4 md:pt-5 space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="section-title mb-0">Rentang Waktu</p>
          <Link
            href={printHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-xs py-1.5 px-3"
          >
            <Printer className="w-3.5 h-3.5" />
            {filter === "bulan" ? `Cetak Bulan ${selectedMonthLabel}` : "Cetak Rekap"}
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide md:flex-wrap md:overflow-visible md:pb-0">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                onClick={() => updateFilter(item.value)}
                className={cn(
                  "flex-shrink-0 whitespace-nowrap text-xs font-semibold rounded-full px-3 py-1.5 border transition-colors",
                  filter === item.value
                    ? "bg-primary-500 text-white border-primary-500"
                    : "bg-white text-slate-600 border-surface-200 hover:border-primary-200"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filter === "bulan" && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 shrink-0">Bulan:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => updateMonth(e.target.value)}
                className="input py-1.5 text-xs w-auto"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 animate-slide-up animate-stagger-1">
        <SummaryCard
          icon={<CalendarDays className="w-4 h-4" />}
          label="Total"
          value={total}
          tone="text-slate-700"
        />
        <SummaryCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="Selesai"
          value={selesai}
          tone="text-primary-600"
        />
        <SummaryCard
          icon={<Clock3 className="w-4 h-4" />}
          label="Belum"
          value={belum}
          tone="text-accent-600"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="card animate-slide-up animate-stagger-2">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-primary-500" />
              <p className="text-sm font-semibold text-slate-700">Tingkat Penyelesaian</p>
            </div>
            <div className="h-2.5 bg-surface-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 rounded-full transition-all duration-500"
                style={{ width: `${persenSelesai}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {persenSelesai}% agenda selesai ({selesai} dari {total}).
            </p>
          </div>

          <div className="card animate-slide-up animate-stagger-3">
            <p className="section-title">Per Kategori</p>
            {perKategori.length === 0 ? (
              <p className="text-sm text-slate-400">Belum ada data pada rentang waktu ini.</p>
            ) : (
              <div className="space-y-3">
                {perKategori.map((item) => {
                  const persentase = Math.round((item.selesai / item.total) * 100);
                  return (
                    <div key={item.key}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className={`badge ${KATEGORI_COLORS[item.key]}`}>{KATEGORI_LABELS[item.key]}</span>
                        <span className="text-slate-500 text-xs">
                          {item.selesai}/{item.total} selesai
                        </span>
                      </div>
                      <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-500 rounded-full"
                          style={{ width: `${persentase}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="animate-slide-up animate-stagger-4 pb-4 xl:pb-0">
          <div className="flex items-center justify-between mb-3">
            <p className="section-title mb-0">Agenda Terbaru</p>
            <Link
              href="/agenda"
              className="text-xs text-primary-600 font-semibold flex items-center gap-0.5"
            >
              Lihat semua <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {agendaList.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-sm text-slate-400">Belum ada agenda pada rentang ini.</p>
            </div>
          ) : (
            <div className="grid gap-2.5 md:gap-3">
              {agendaList.slice(0, 6).map((agenda) => (
                <Link
                  key={agenda.id}
                  href={`/agenda/${agenda.id}`}
                  className="card block active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 line-clamp-1">
                        {agenda.judul}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {formatTanggal(agenda.tanggal_mulai, "d MMM yyyy")} - {agenda.lokasi || "Tanpa lokasi"}
                      </p>
                    </div>
                    <span className={`badge ${STATUS_COLORS[agenda.status as StatusAgenda]}`}>
                      {STATUS_LABELS[agenda.status as StatusAgenda]}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="card p-3">
      <div className={`inline-flex items-center gap-1 text-xs font-semibold ${tone}`}>
        {icon}
        {label}
      </div>
      <p className="mt-1 text-2xl font-display font-bold text-slate-800">{value}</p>
    </div>
  );
}

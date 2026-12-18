"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import type { Agenda, KategoriAgenda } from "@/types";
import {
  cn,
  formatWaktu,
  KATEGORI_COLORS,
  KATEGORI_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from "@/lib/utils";

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export default function AgendaCalendarView({ agendas }: { agendas: Agenda[] }) {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const agendasByDay = useMemo(() => {
    const map = new Map<string, Agenda[]>();
    for (const item of agendas) {
      const key = format(new Date(item.tanggal_mulai), "yyyy-MM-dd");
      const existing = map.get(key) ?? [];
      existing.push(item);
      map.set(key, existing);
    }
    return map;
  }, [agendas]);

  const selectedKey = format(selectedDate, "yyyy-MM-dd");
  const selectedAgendas = agendasByDay.get(selectedKey) ?? [];
  const today = new Date();

  return (
    <div className="space-y-4 pb-4">
      <div className="card p-3 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display font-bold text-base sm:text-lg text-slate-800 capitalize">
            {format(currentMonth, "MMMM yyyy", { locale: idLocale })}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCurrentMonth(startOfMonth(now));
                setSelectedDate(now);
              }}
              className="btn-secondary text-xs px-2.5 py-1.5"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              className="btn-ghost p-1.5 border border-surface-200 rounded-xl"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              className="btn-ghost p-1.5 border border-surface-200 rounded-xl"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1.5">
          {DAY_HEADERS.map((d) => (
            <div
              key={d}
              className="text-center text-[11px] font-semibold text-slate-400 py-1"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const dayAgendas = agendasByDay.get(key) ?? [];
            const inMonth = isSameMonth(day, currentMonth);
            const isToday = isSameDay(day, today);
            const isSelected = isSameDay(day, selectedDate);

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={cn(
                  "min-h-[3.25rem] sm:min-h-[5.25rem] rounded-xl border p-1 sm:p-1.5 text-left flex flex-col justify-between transition-colors",
                  inMonth ? "bg-white border-surface-100" : "bg-surface-50/60 border-transparent text-slate-400",
                  isSelected && "border-primary-500 ring-2 ring-primary-100 bg-primary-50/30",
                  !isSelected && "hover:border-primary-200"
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={cn(
                      "inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-semibold",
                      isToday
                        ? "bg-primary-500 text-white"
                        : inMonth
                        ? "text-slate-700"
                        : "text-slate-400"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  {dayAgendas.length > 0 && (
                    <span className="text-[10px] font-bold text-primary-600 sm:hidden">
                      {dayAgendas.length}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 w-full hidden sm:block">
                  {dayAgendas.slice(0, 2).map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        "truncate rounded px-1 py-0.5 text-[10px] font-medium",
                        KATEGORI_COLORS[item.kategori as KategoriAgenda]
                      )}
                    >
                      {item.judul}
                    </div>
                  ))}
                  {dayAgendas.length > 2 && (
                    <div className="text-[10px] font-semibold text-primary-600 px-1">
                      +{dayAgendas.length - 2} lagi
                    </div>
                  )}
                </div>

                {dayAgendas.length > 0 && (
                  <div className="flex gap-0.5 sm:hidden mt-1">
                    {dayAgendas.slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className="w-1.5 h-1.5 rounded-full bg-primary-500"
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm sm:text-base text-slate-800 capitalize">
            Agenda {format(selectedDate, "EEEE, d MMMM yyyy", { locale: idLocale })}
          </h3>
          <span className="badge bg-primary-50 text-primary-700">
            {selectedAgendas.length} kegiatan
          </span>
        </div>

        {selectedAgendas.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-400 py-3">
            Tidak ada agenda pada tanggal ini.
          </p>
        ) : (
          <div className="grid gap-2.5 md:grid-cols-2">
            {selectedAgendas.map((item) => (
              <Link
                key={item.id}
                href={`/agenda/${item.id}`}
                className="rounded-xl border border-surface-100 bg-surface-50/50 p-3 hover:border-primary-200 transition-colors block"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`badge mb-1 ${KATEGORI_COLORS[item.kategori as KategoriAgenda]}`}>
                      {KATEGORI_LABELS[item.kategori as KategoriAgenda]}
                    </span>
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {item.judul}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 mt-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {formatWaktu(item.tanggal_mulai)} - {formatWaktu(item.tanggal_selesai)}
                      </span>
                      {item.lokasi && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {item.lokasi}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`badge shrink-0 ${STATUS_COLORS[item.status]}`}>
                    {STATUS_LABELS[item.status]}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

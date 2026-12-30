"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, List, Search } from "lucide-react";
import { cn, KATEGORI_OPTIONS } from "@/lib/utils";

const KATEGORI_FILTER_OPTS = [{ value: "semua", label: "Semua Kategori" }, ...KATEGORI_OPTIONS];

const STATUS_OPTS = [
  { value: "semua", label: "Semua Status" },
  { value: "planned", label: "Direncanakan" },
  { value: "completed", label: "Selesai" },
];

const SORT_OPTS = [
  { value: "tanggal_desc", label: "Tanggal: Terbaru" },
  { value: "tanggal_asc", label: "Tanggal: Terlama" },
  { value: "status", label: "Status" },
];

export default function AgendaFilters() {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");

  useEffect(() => {
    setQ(sp.get("q") ?? "");
  }, [sp]);

  const activeKategori = sp.get("kategori") ?? "semua";
  const activeStatus = sp.get("status") ?? "semua";
  const activeSort = sp.get("sort") ?? "tanggal_desc";
  const activeView = sp.get("view") === "kalender" ? "kalender" : "list";
  const activeDari = sp.get("dari") ?? "";
  const activeSampai = sp.get("sampai") ?? "";

  const navigateWithParams = useCallback(
    (params: URLSearchParams) => {
      const query = params.toString();
      router.push(query ? `/agenda?${query}` : "/agenda");
    },
    [router]
  );

  const update = useCallback(
    (key: string, val: string) => {
      const params = new URLSearchParams(sp.toString());

      if (key === "sort") {
        if (!val || val === "tanggal_desc") params.delete(key);
        else params.set(key, val);
      } else if (key === "view") {
        if (!val || val === "list") params.delete(key);
        else params.set(key, val);
      } else if (key === "dari" || key === "sampai") {
        if (!val) params.delete(key);
        else params.set(key, val);
      } else {
        if (!val || val === "semua") params.delete(key);
        else params.set(key, val);
      }

      navigateWithParams(params);
    },
    [sp, navigateWithParams]
  );

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(sp.toString());
    if (!q.trim()) params.delete("q");
    else params.set("q", q.trim());
    navigateWithParams(params);
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_190px_auto]">
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onBlur={() => {
              const params = new URLSearchParams(sp.toString());
              if (!q.trim()) params.delete("q");
              else params.set("q", q.trim());
              navigateWithParams(params);
            }}
            placeholder="Cari nama kegiatan, lokasi, atau notulen rapat..."
            className="input pl-9"
          />
        </form>

        <select
          className="input"
          value={activeSort}
          onChange={(e) => update("sort", e.target.value)}
        >
          {SORT_OPTS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 rounded-xl border border-surface-200 bg-white p-1">
          <button
            type="button"
            onClick={() => update("view", "list")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
              activeView === "list"
                ? "bg-primary-500 text-white"
                : "text-slate-600 hover:bg-surface-50"
            )}
          >
            <List className="w-3.5 h-3.5" />
            Daftar
          </button>
          <button
            type="button"
            onClick={() => update("view", "kalender")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
              activeView === "kalender"
                ? "bg-primary-500 text-white"
                : "text-slate-600 hover:bg-surface-50"
            )}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Kalender
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">Dari</span>
          <input
            type="date"
            value={activeDari}
            onChange={(e) => update("dari", e.target.value)}
            className="input py-1.5 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">Sampai</span>
          <input
            type="date"
            value={activeSampai}
            onChange={(e) => update("sampai", e.target.value)}
            className="input py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide md:flex-wrap md:overflow-visible md:pb-0">
          {KATEGORI_FILTER_OPTS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update("kategori", opt.value)}
              className={cn(
                "flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all duration-150",
                activeKategori === opt.value
                  ? "bg-primary-500 text-white border-primary-500"
                  : "bg-white text-slate-600 border-surface-200 hover:border-primary-200"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide md:flex-wrap md:overflow-visible md:pb-0">
          {STATUS_OPTS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update("status", opt.value)}
              className={cn(
                "flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all duration-150",
                activeStatus === opt.value
                  ? "bg-slate-700 text-white border-slate-700"
                  : "bg-white text-slate-600 border-surface-200 hover:border-slate-300"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  formatTanggal,
  formatWaktu,
  KATEGORI_COLORS,
  KATEGORI_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from "@/lib/utils";
import { CalendarDays, MapPin, Clock, Download, Printer } from "lucide-react";
import type { Agenda, KategoriAgenda, StatusAgenda } from "@/types";
import dynamicImport from "next/dynamic";
import AgendaFilters from "@/components/agenda/AgendaFilters";

const AgendaCalendarView = dynamicImport(
  () => import("@/components/agenda/AgendaCalendarView"),
  {
    loading: () => (
      <div className="card py-12 text-center text-sm text-slate-500">
        Memuat kalender...
      </div>
    ),
  }
);

export const dynamic = "force-dynamic";

type SortAgenda = "tanggal_desc" | "tanggal_asc" | "status";
type SearchParams = {
  kategori?: string;
  status?: string;
  q?: string;
  sort?: SortAgenda;
  view?: string;
  dari?: string;
  sampai?: string;
  page?: string;
};

const PAGE_SIZE = 50;

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/auth/login");

  const params = await searchParams;
  const { kategori, status, q, dari, sampai } = params;
  const sort: SortAgenda = params.sort ?? "tanggal_desc";
  const isCalendarView = params.view === "kalender";
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1;

  let query = supabase
    .from("agenda")
    .select("id, user_id, judul, kategori, tanggal_mulai, tanggal_selesai, lokasi, status")
    .eq("user_id", user.id);

  if (isCalendarView) {
    query = query.limit(200);
  } else {
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE;
    query = query.range(from, to);
  }

  if (kategori && kategori !== "semua") query = query.eq("kategori", kategori);
  if (status && status !== "semua") query = query.eq("status", status);
  if (q?.trim()) {
    const safeQ = q.trim().replace(/[,()]/g, " ");
    query = query.or(
      `judul.ilike.%${safeQ}%,lokasi.ilike.%${safeQ}%,deskripsi.ilike.%${safeQ}%`
    );
  }
  if (dari) query = query.gte("tanggal_mulai", `${dari}T00:00:00+07:00`);
  if (sampai) query = query.lte("tanggal_mulai", `${sampai}T23:59:59+07:00`);

  if (sort === "tanggal_asc") {
    query = query.order("tanggal_mulai", { ascending: true });
  } else if (sort === "status") {
    query = query
      .order("status", { ascending: true })
      .order("tanggal_mulai", { ascending: false });
  } else {
    query = query.order("tanggal_mulai", { ascending: false });
  }

  const { data: agendaList } = await query;
  const rawList = (agendaList ?? []) as Agenda[];
  const hasMore = !isCalendarView && rawList.length > PAGE_SIZE;
  const list = isCalendarView ? rawList : rawList.slice(0, PAGE_SIZE);

  function buildPageHref(targetPage: number) {
    const pageParams = new URLSearchParams();
    if (kategori && kategori !== "semua") pageParams.set("kategori", kategori);
    if (status && status !== "semua") pageParams.set("status", status);
    if (q) pageParams.set("q", q);
    if (dari) pageParams.set("dari", dari);
    if (sampai) pageParams.set("sampai", sampai);
    if (sort && sort !== "tanggal_desc") pageParams.set("sort", sort);
    if (targetPage > 1) pageParams.set("page", String(targetPage));
    const qs = pageParams.toString();
    return qs ? `/agenda?${qs}` : "/agenda";
  }
  const hasActiveFilter =
    (kategori && kategori !== "semua") ||
    (status && status !== "semua") ||
    Boolean(q?.trim()) ||
    Boolean(dari) ||
    Boolean(sampai) ||
    (sort && sort !== "tanggal_desc");

  const exportParams = new URLSearchParams();
  if (kategori && kategori !== "semua") exportParams.set("kategori", kategori);
  if (status && status !== "semua") exportParams.set("status", status);
  if (q) exportParams.set("q", q);
  if (sort && sort !== "tanggal_desc") exportParams.set("sort", sort);

  const csvParams = new URLSearchParams(exportParams.toString());
  csvParams.set("format", "csv");

  const excelParams = new URLSearchParams(exportParams.toString());
  excelParams.set("format", "excel");

  const csvHref = `/api/agenda/export?${csvParams.toString()}`;
  const excelHref = `/api/agenda/export?${excelParams.toString()}`;
  const printParams = new URLSearchParams(exportParams.toString());
  printParams.set("autoprint", "1");
  const printHref = `/agenda/print?${printParams.toString()}`;

  return (
    <div className="min-h-screen">
      <div className="page-header">
        <h1 className="font-display font-bold text-lg text-slate-800">Agenda</h1>
      </div>

      <div className="px-4 md:px-6 pt-4 md:pt-5 space-y-4">
        <AgendaFilters />

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2 animate-fade-in">
          <Link href={printHref} className="btn-secondary text-[11px] sm:text-xs px-2 sm:px-4">
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Print / PDF</span>
          </Link>
          <a href={csvHref} className="btn-secondary text-[11px] sm:text-xs px-2 sm:px-4" download>
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">CSV</span>
          </a>
          <a href={excelHref} className="btn-secondary text-[11px] sm:text-xs px-2 sm:px-4" download>
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Excel</span>
          </a>
        </div>

        {isCalendarView ? (
          <AgendaCalendarView agendas={list} />
        ) : list.length === 0 ? (
          <div className="card text-center py-12 animate-fade-in">
            <CalendarDays className="w-12 h-12 text-surface-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600">
              {hasActiveFilter ? "Tidak ada agenda pada filter ini" : "Belum ada agenda"}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {hasActiveFilter ? "Hapus filter agar semua data tampil kembali." : "Tap tombol + untuk menambah"}
            </p>
            {hasActiveFilter && (
              <div className="mt-3">
                <Link href="/agenda" className="btn-secondary text-xs">
                  Reset Filter
                </Link>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-2.5 md:gap-3 md:grid-cols-2 xl:hidden pb-4">
              {list.map((item, i) => (
                <Link
                  key={item.id}
                  href={`/agenda/${item.id}`}
                  className="card h-full block active:scale-[0.98] transition-transform animate-slide-up"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="flex items-start gap-3 h-full">
                    <div
                      className={`w-1 self-stretch rounded-full flex-shrink-0 mt-0.5 ${
                        item.status === "completed" ? "bg-primary-400" : "bg-slate-200"
                      }`}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-800 line-clamp-2 flex-1">
                          {item.judul}
                        </p>
                        <span
                          className={`badge flex-shrink-0 ${
                            STATUS_COLORS[item.status as StatusAgenda]
                          }`}
                        >
                          {STATUS_LABELS[item.status as StatusAgenda]}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <CalendarDays className="w-3 h-3" />
                          {formatTanggal(item.tanggal_mulai, "d MMM yyyy")}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="w-3 h-3" />
                          {formatWaktu(item.tanggal_mulai)}
                        </span>
                        {item.lokasi && (
                          <span className="flex items-center gap-1 text-xs text-slate-500 truncate max-w-[160px]">
                            <MapPin className="w-3 h-3 flex-shrink-0" />
                            {item.lokasi}
                          </span>
                        )}
                      </div>

                      <div className="mt-2">
                        <span
                          className={`badge text-[11px] ${
                            KATEGORI_COLORS[item.kategori as KategoriAgenda]
                          }`}
                        >
                          {KATEGORI_LABELS[item.kategori as KategoriAgenda]}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="hidden xl:block pb-4 animate-fade-in">
              <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-surface-50 border-b border-surface-100">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Nama Kegiatan</th>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Tanggal</th>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Waktu</th>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Lokasi</th>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Kategori</th>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                        <th className="text-left px-4 py-3 font-semibold text-slate-600">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((item) => (
                        <tr key={item.id} className="border-b border-surface-100 last:border-0 hover:bg-surface-50/60 transition-colors">
                          <td className="px-4 py-3 min-w-[260px]">
                            <p className="font-semibold text-slate-800 line-clamp-2">{item.judul}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                            {formatTanggal(item.tanggal_mulai, "d MMM yyyy")}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                            {formatWaktu(item.tanggal_mulai)} - {formatWaktu(item.tanggal_selesai)}
                          </td>
                          <td className="px-4 py-3 max-w-[200px] truncate text-slate-600">
                            {item.lokasi || "-"}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`badge text-[11px] ${KATEGORI_COLORS[item.kategori as KategoriAgenda]}`}>
                              {KATEGORI_LABELS[item.kategori as KategoriAgenda]}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`badge ${STATUS_COLORS[item.status as StatusAgenda]}`}>
                              {STATUS_LABELS[item.status as StatusAgenda]}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Link
                              href={`/agenda/${item.id}`}
                              className="text-xs font-semibold text-primary-600 hover:text-primary-700"
                            >
                              Buka detail
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {(currentPage > 1 || hasMore) && (
              <div className="flex items-center justify-between gap-3 pb-6">
                {currentPage > 1 ? (
                  <Link href={buildPageHref(currentPage - 1)} className="btn-secondary text-xs">
                    Sebelumnya
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-xs font-medium text-slate-500">
                  Halaman {currentPage}
                </span>
                {hasMore ? (
                  <Link href={buildPageHref(currentPage + 1)} className="btn-secondary text-xs">
                    Berikutnya
                  </Link>
                ) : (
                  <span />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

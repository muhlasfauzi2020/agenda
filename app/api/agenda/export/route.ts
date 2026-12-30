import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import {
  formatNotulenRapat,
  formatTanggal,
  formatWaktu,
  KATEGORI_LABELS,
  STATUS_LABELS,
} from "@/lib/utils";
import type { Agenda, KategoriAgenda, StatusAgenda } from "@/types";

type SortAgenda = "tanggal_desc" | "tanggal_asc" | "status";
type ExportFormat = "csv" | "excel";

export const dynamic = "force-dynamic";

function csvEscape(value: string) {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatRows(list: Agenda[]) {
  return list.map((item, idx) => {
    const kategori = KATEGORI_LABELS[item.kategori as KategoriAgenda] ?? item.kategori;
    const status = STATUS_LABELS[item.status as StatusAgenda] ?? item.status;

    return {
      no: String(idx + 1),
      judul: item.judul ?? "",
      kategori,
      status,
      tanggal: formatTanggal(item.tanggal_mulai, "d MMM yyyy"),
      waktu: `${formatWaktu(item.tanggal_mulai)} - ${formatWaktu(item.tanggal_selesai)}`,
      lokasi: item.lokasi ?? "-",
      deskripsi: item.deskripsi ? formatNotulenRapat(item.deskripsi) : "",
    };
  });
}

function toCsv(list: Agenda[]) {
  const headers = [
    "No",
    "Nama Kegiatan",
    "Kategori",
    "Status",
    "Tanggal",
    "Waktu",
    "Lokasi",
    "Notulen Rapat",
  ];

  const rows = formatRows(list).map((row) =>
    [
      row.no,
      row.judul,
      row.kategori,
      row.status,
      row.tanggal,
      row.waktu,
      row.lokasi,
      row.deskripsi,
    ]
      .map((value) => csvEscape(value))
      .join(",")
  );

  return [headers.join(","), ...rows].join("\r\n");
}

function htmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toExcelHtml(list: Agenda[]) {
  const rows = formatRows(list)
    .map(
      (row) => `
        <tr>
          <td>${htmlEscape(row.no)}</td>
          <td>${htmlEscape(row.judul)}</td>
          <td>${htmlEscape(row.kategori)}</td>
          <td>${htmlEscape(row.status)}</td>
          <td>${htmlEscape(row.tanggal)}</td>
          <td>${htmlEscape(row.waktu)}</td>
          <td>${htmlEscape(row.lokasi)}</td>
          <td>${htmlEscape(row.deskripsi)}</td>
        </tr>`
    )
    .join("");

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 12px; }
          th, td { border: 1px solid #dbe3ec; padding: 8px; text-align: left; }
          th { background: #f3f7fb; font-weight: 700; }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Nama Kegiatan</th>
              <th>Kategori</th>
              <th>Status</th>
              <th>Tanggal</th>
              <th>Waktu</th>
              <th>Lokasi</th>
              <th>Notulen Rapat</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>`;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const kategori = url.searchParams.get("kategori");
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");
  const sort = (url.searchParams.get("sort") as SortAgenda | null) ?? "tanggal_desc";
  const format = (url.searchParams.get("format") as ExportFormat | null) ?? "csv";

  let query = supabase
    .from("agenda")
    .select("id, judul, kategori, status, tanggal_mulai, tanggal_selesai, lokasi, deskripsi")
    .eq("user_id", user.id)
    .limit(1000);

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

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const list = (data ?? []) as Agenda[];
  const datePart = new Date().toISOString().slice(0, 10);

  if (format === "excel") {
    const body = toExcelHtml(list);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="agendaku-${datePart}.xls"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csvBody = `\uFEFF${toCsv(list)}`;
  return new NextResponse(csvBody, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="agendaku-${datePart}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}



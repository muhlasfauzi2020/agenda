import type { KategoriAgenda, StatusAgenda } from "@/types";

const WIB_TIMEZONE = "Asia/Jakarta";
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

type ClassDictionary = Record<string, boolean | null | undefined>;
type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassDictionary
  | ClassValue[];

type IntlParts = Record<string, string>;

function parseDate(value: string): Date | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function getWibParts(date: Date, options: Intl.DateTimeFormatOptions): IntlParts {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    ...options,
  });

  const parts: IntlParts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  return parts;
}

function parseWibLocalInput(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  return {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };
}

function collectClasses(value: ClassValue, target: string[]) {
  if (!value) return;

  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    if (text) target.push(text);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) collectClasses(item, target);
    return;
  }

  if (typeof value === "object") {
    for (const [key, enabled] of Object.entries(value)) {
      if (enabled) {
        const text = key.trim();
        if (text) target.push(text);
      }
    }
  }
}

export function cn(...inputs: ClassValue[]) {
  const classes: string[] = [];
  for (const input of inputs) collectClasses(input, classes);
  return classes.join(" ");
}

export function formatTanggal(value: string, pattern = "d MMMM yyyy") {
  const date = parseDate(value);
  if (!date) return "-";

  if (pattern === "d MMM yyyy") {
    const parts = getWibParts(date, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return `${parts.day} ${parts.month} ${parts.year}`;
  }

  if (pattern === "EEEE, d MMMM yyyy") {
    const parts = getWibParts(date, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
  }

  const parts = getWibParts(date, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `${parts.day} ${parts.month} ${parts.year}`;
}

export function formatWaktu(value: string) {
  const date = parseDate(value);
  if (!date) return "-";

  const parts = getWibParts(date, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  });

  return `${parts.hour}:${parts.minute}`;
}

export function toIsoFromWibLocalInput(value: string) {
  const parsed = parseWibLocalInput(value);
  if (!parsed) {
    const fallback = parseDate(value);
    return fallback ? fallback.toISOString() : "";
  }

  const utcTime = Date.UTC(
    parsed.year,
    parsed.month - 1,
    parsed.day,
    parsed.hour - 7,
    parsed.minute,
    0,
    0
  );

  return new Date(utcTime).toISOString();
}

export function toWibLocalInput(value: string) {
  const date = parseDate(value);
  if (!date) return "";

  const parts = getWibParts(date, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  });

  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function getWibRangeAnchors(reference = new Date()) {
  const shiftedMs = reference.getTime() + WIB_OFFSET_MS;
  const shifted = new Date(shiftedMs);

  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();

  const dayStartShiftedMs = Date.UTC(year, month, day, 0, 0, 0, 0);
  const dayEndShiftedMs = dayStartShiftedMs + ONE_DAY_MS - 1;

  const wibWeekday = shifted.getUTCDay();
  const daysFromMonday = (wibWeekday + 6) % 7;
  const weekStartShiftedMs = dayStartShiftedMs - daysFromMonday * ONE_DAY_MS;
  const weekEndShiftedMs = weekStartShiftedMs + ONE_DAY_MS * 7 - 1;

  const monthStartShiftedMs = Date.UTC(year, month, 1, 0, 0, 0, 0);
  const monthEndShiftedMs = Date.UTC(year, month + 1, 1, 0, 0, 0, 0) - 1;

  return {
    dayStartIso: new Date(dayStartShiftedMs - WIB_OFFSET_MS).toISOString(),
    dayEndIso: new Date(dayEndShiftedMs - WIB_OFFSET_MS).toISOString(),
    weekStartIso: new Date(weekStartShiftedMs - WIB_OFFSET_MS).toISOString(),
    weekEndIso: new Date(weekEndShiftedMs - WIB_OFFSET_MS).toISOString(),
    monthStartIso: new Date(monthStartShiftedMs - WIB_OFFSET_MS).toISOString(),
    monthEndIso: new Date(monthEndShiftedMs - WIB_OFFSET_MS).toISOString(),
  };
}

export function getGreeting(date = new Date()) {
  const parts = getWibParts(date, {
    hour: "2-digit",
    hour12: false,
    hourCycle: "h23",
  });
  const hour = Number(parts.hour ?? "0");

  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export const KATEGORI_LABELS: Record<KategoriAgenda, string> = {
  rapat_dinas: "Rapat Dinas",
  rapat_sekolah: "Rapat Sekolah",
  pelatihan: "Pelatihan",
  sosialisasi: "Sosialisasi",
  kegiatan_dinas: "Kegiatan Dinas",
  kegiatan_sekolah: "Kegiatan Sekolah",
};

export const KATEGORI_ORDER: KategoriAgenda[] = [
  "rapat_dinas",
  "rapat_sekolah",
  "pelatihan",
  "sosialisasi",
  "kegiatan_dinas",
  "kegiatan_sekolah",
];

export const KATEGORI_OPTIONS: { value: KategoriAgenda; label: string }[] = KATEGORI_ORDER.map(
  (value) => ({
    value,
    label: KATEGORI_LABELS[value],
  })
);

export const KATEGORI_COLORS: Record<KategoriAgenda, string> = {
  rapat_dinas: "bg-sky-50 text-sky-700 border border-sky-200",
  rapat_sekolah: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  pelatihan: "bg-violet-50 text-violet-700 border border-violet-200",
  sosialisasi: "bg-amber-50 text-amber-700 border border-amber-200",
  kegiatan_dinas: "bg-indigo-50 text-indigo-700 border border-indigo-200",
  kegiatan_sekolah: "bg-primary-50 text-primary-700 border border-primary-200",
};

export const STATUS_LABELS: Record<StatusAgenda, string> = {
  planned: "Direncanakan",
  completed: "Selesai",
};

export function formatNotulenRapat(text: string): string {
  if (!text) return "";

  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";

      // Pecah penomoran inline seperti "1. ...", "2. ...", "a. ...", "A. ..." ke baris baru.
      // Menghindari pemecahan angka desimal/ribuan (1.5, 1.000) dan singkatan (s.d., a.n.).
      const broken = trimmed.replace(
        /[ \t]+((?:\d+\.(?!\d)|[a-zA-Z]\.(?=\s)))/g,
        "\n$1"
      );

      return broken
        .split("\n")
        .map((part) => part.replace(/^(\d+\.)([^\s.\d])/, "$1 $2"))
        .join("\n");
    })
    .join("\n");
}

export const STATUS_COLORS: Record<StatusAgenda, string> = {
  planned: "bg-slate-100 text-slate-600 border border-slate-200",
  completed: "bg-primary-50 text-primary-700 border border-primary-200",
};

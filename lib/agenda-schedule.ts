import { addMonths, addWeeks } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";

export type RepeatMode = "none" | "weekly_4" | "monthly_3";

export interface ScheduleConflict {
  id: string;
  judul: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
}

export async function findScheduleConflicts(
  supabase: SupabaseClient,
  userId: string,
  startIso: string,
  endIso: string,
  excludeAgendaId?: string
): Promise<ScheduleConflict[]> {
  let query = supabase
    .from("agenda")
    .select("id, judul, tanggal_mulai, tanggal_selesai")
    .eq("user_id", userId)
    .lt("tanggal_mulai", endIso)
    .gt("tanggal_selesai", startIso)
    .order("tanggal_mulai")
    .limit(5);

  if (excludeAgendaId) {
    query = query.neq("id", excludeAgendaId);
  }

  const { data } = await query;
  return (data ?? []) as ScheduleConflict[];
}

export function buildRecurringSlots(
  startIso: string,
  endIso: string,
  repeatMode: RepeatMode
): Array<{ tanggal_mulai: string; tanggal_selesai: string }> {
  const start = new Date(startIso);
  const end = new Date(endIso);

  if (repeatMode === "weekly_4") {
    return Array.from({ length: 4 }, (_, index) => ({
      tanggal_mulai: addWeeks(start, index).toISOString(),
      tanggal_selesai: addWeeks(end, index).toISOString(),
    }));
  }

  if (repeatMode === "monthly_3") {
    return Array.from({ length: 3 }, (_, index) => ({
      tanggal_mulai: addMonths(start, index).toISOString(),
      tanggal_selesai: addMonths(end, index).toISOString(),
    }));
  }

  return [{ tanggal_mulai: startIso, tanggal_selesai: endIso }];
}

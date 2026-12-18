"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StatusAgenda } from "@/types";

export default function AgendaStatusButton({
  agendaId,
  currentStatus,
}: {
  agendaId: string;
  currentStatus: StatusAgenda;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [status, setStatus] = useState<StatusAgenda>(currentStatus);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    const next: StatusAgenda = status === "completed" ? "planned" : "completed";
    const { error } = await supabase
      .from("agenda")
      .update({ status: next })
      .eq("id", agendaId);
    if (!error) {
      setStatus(next);
      router.refresh();
    }
    setLoading(false);
  }

  const done = status === "completed";

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={cn(
        "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all duration-200",
        done
          ? "bg-primary-50 text-primary-700 border-2 border-primary-200"
          : "bg-primary-500 text-white shadow-float active:scale-[0.98]"
      )}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : done ? (
        <CheckCircle2 className="w-4 h-4" />
      ) : (
        <Circle className="w-4 h-4" />
      )}
      {done ? "Sudah selesai - batalkan" : "Tandai selesai"}
    </button>
  );
}

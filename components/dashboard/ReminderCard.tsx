"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, CheckCircle2 } from "lucide-react";
import { DEFAULT_FAVICON_PATH, getStoredLogoUrl } from "@/lib/branding";

interface Props {
  plannedTodayCount: number;
  upcomingFollowUpsCount: number;
  nextAgendaTitle?: string | null;
}

export default function ReminderCard({
  plannedTodayCount,
  upcomingFollowUpsCount,
  nextAgendaTitle,
}: Props) {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [notified, setNotified] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
  }, []);

  async function handleEnableReminder() {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result === "granted" && !notified) {
      const body =
        plannedTodayCount > 0
          ? `Ada ${plannedTodayCount} agenda hari ini${nextAgendaTitle ? ` (${nextAgendaTitle})` : ""}.`
          : upcomingFollowUpsCount > 0
          ? `Ada ${upcomingFollowUpsCount} tindak lanjut mendekati tenggat.`
          : "Pengingat AGENDAKU aktif.";

      try {
        const iconUrl = getStoredLogoUrl() || DEFAULT_FAVICON_PATH;
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification("Pengingat AGENDAKU", {
            body,
            icon: iconUrl,
          });
        } else {
          new Notification("Pengingat AGENDAKU", { body, icon: iconUrl });
        }
        setNotified(true);
      } catch {
        // Abaikan jika browser memblokir notifikasi langsung
      }
    }
  }

  return (
    <div className="card space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary-500" />
          <p className="text-sm font-semibold text-slate-700">Pengingat Agenda</p>
        </div>
        {permission === "granted" && (
          <span className="badge bg-primary-50 text-primary-700 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Aktif
          </span>
        )}
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">
        {plannedTodayCount > 0
          ? `${plannedTodayCount} agenda terjadwal hari ini`
          : "Tidak ada agenda terjadwal tersisa hari ini"}
        {upcomingFollowUpsCount > 0
          ? ` • ${upcomingFollowUpsCount} tindak lanjut tenggat ≤ 3 hari`
          : ""}
        .
      </p>

      {permission !== "unsupported" && permission !== "granted" && (
        <button
          type="button"
          onClick={handleEnableReminder}
          className="btn-secondary w-full text-xs py-2"
        >
          <BellRing className="w-3.5 h-3.5 text-primary-600" />
          Aktifkan Notifikasi Browser
        </button>
      )}
    </div>
  );
}

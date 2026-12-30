"use client";

import { useEffect, useRef } from "react";

export default function AutoPrintTrigger({ enabled }: { enabled: boolean }) {
  const hasPrintedRef = useRef(false);

  useEffect(() => {
    if (!enabled || hasPrintedRef.current) return;
    hasPrintedRef.current = true;

    let cancelled = false;
    let timerId: number | undefined;

    const triggerPrint = () => {
      if (cancelled) return;
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.print();
    };

    const images = Array.from(document.images);
    const pending = images.filter((img) => !img.complete);

    if (pending.length === 0) {
      timerId = window.setTimeout(triggerPrint, 420);
    } else {
      let remaining = pending.length;
      const onDone = () => {
        remaining -= 1;
        if (remaining <= 0) {
          timerId = window.setTimeout(triggerPrint, 200);
        }
      };

      pending.forEach((img) => {
        img.addEventListener("load", onDone, { once: true });
        img.addEventListener("error", onDone, { once: true });
      });

      timerId = window.setTimeout(triggerPrint, 4000);
    }

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [enabled]);

  return null;
}

"use client";

import { useEffect, useRef } from "react";

export default function AutoPrintTrigger({ enabled }: { enabled: boolean }) {
  const hasPrintedRef = useRef(false);

  useEffect(() => {
    if (!enabled || hasPrintedRef.current) return;

    hasPrintedRef.current = true;

    const timer = window.setTimeout(() => {
      window.print();
    }, 420);

    return () => window.clearTimeout(timer);
  }, [enabled]);

  return null;
}

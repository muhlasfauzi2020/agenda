'use client';

import { usePWA } from '@/hooks/usePWA';

export default function PWAProvider({ children }: { children: React.ReactNode }) {
  usePWA();
  return <>{children}</>;
}
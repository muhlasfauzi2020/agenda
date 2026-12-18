'use client';

import { useEffect } from 'react';

function isLocalOrPrivateHost(hostname: string) {
  if (hostname === 'localhost' || hostname === '::1' || hostname === '0.0.0.0') return true;
  if (/^127(?:\.\d{1,3}){3}$/.test(hostname)) return true;
  if (/^10(?:\.\d{1,3}){3}$/.test(hostname)) return true;
  if (/^192\.168(?:\.\d{1,3}){2}$/.test(hostname)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2}$/.test(hostname)) return true;
  return false;
}

function cleanupPWAArtifacts() {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
    .catch((err) => console.warn('[PWA] SW cleanup failed:', err));

  if ('caches' in window) {
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.map((key) => caches.delete(key)))
      )
      .catch((err) => console.warn('[PWA] Cache cleanup failed:', err));
  }
}

export function usePWA() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const hostname = window.location.hostname;
    const enablePWA = process.env.NEXT_PUBLIC_ENABLE_PWA === 'true';
    const shouldDisablePWA =
      !enablePWA || process.env.NODE_ENV !== 'production' || isLocalOrPrivateHost(hostname);

    if (shouldDisablePWA) {
      cleanupPWAArtifacts();
      return;
    }

    let hasReloaded = false;
    const reloadOnce = () => {
      if (hasReloaded) return;
      hasReloaded = true;
      window.location.reload();
    };

    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('[PWA] SW registered:', reg.scope);
        reg.update().catch(() => {});

        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }

        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;

          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              worker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch((err) => console.warn('[PWA] SW registration failed:', err));

    navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', reloadOnce);
    };
  }, []);
}

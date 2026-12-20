const CACHE_PREFIX = "agendaku_cache_";
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

interface CacheEnvelope<T> {
  value: T;
  expiresAt: number;
}

export interface NonSensitiveProfileCache {
  name: string;
  jabatan: string;
  nip: string;
  namaSekolah: string;
}

export function setDailyCache<T>(key: string, value: T, ttlMs = DEFAULT_TTL_MS): void {
  if (typeof window === "undefined") return;
  try {
    const payload: CacheEnvelope<T> = {
      value,
      expiresAt: Date.now() + ttlMs,
    };
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
  } catch {
    // Abaikan jika localStorage penuh atau diblokir di mode privasi/iframe
  }
}

export function getDailyCache<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.expiresAt !== "number" || Date.now() > parsed.expiresAt) {
      window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }
    return parsed.value;
  } catch {
    return null;
  }
}

export function clearNonSensitiveCache(): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

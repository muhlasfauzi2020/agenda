export const LOGO_STORAGE_KEY = "agendaku_custom_logo_url_v2";
export const LOGO_UPDATED_EVENT = "agendaku-logo-updated";
export const DEFAULT_LOGO_PATH = "/logo_agenda.png";
export const DEFAULT_FAVICON_PATH = "/icons/agendaku-192.png";
export const DEFAULT_MANIFEST_PATH = "/manifest.json";

export function getStoredLogoUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(LOGO_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function buildManifestUrl(logoUrl: string | null): string {
  const cleanUrl = logoUrl && logoUrl.trim() ? logoUrl.trim() : null;
  if (!cleanUrl) return DEFAULT_MANIFEST_PATH;
  return `/api/manifest?logo=${encodeURIComponent(cleanUrl)}`;
}

function replaceIconLink(rel: string, href: string, type = "image/png", sizes?: string) {
  const link = document.createElement("link");
  link.rel = rel;
  link.type = type;
  if (sizes) link.sizes = sizes;
  link.href = href;
  link.setAttribute("data-agendaku-dynamic-icon", "1");
  document.head.appendChild(link);
}

export function applyManifest(url: string | null) {
  if (typeof document === "undefined" || !document.head) return;
  const manifestHref = buildManifestUrl(url);

  const existing = document.head.querySelectorAll('link[rel="manifest"]');
  existing.forEach((node) => node.parentNode?.removeChild(node));

  const link = document.createElement("link");
  link.rel = "manifest";
  link.href = manifestHref;
  link.setAttribute("data-agendaku-dynamic-manifest", "1");
  document.head.appendChild(link);
}

export function applyFavicon(url: string | null) {
  if (typeof document === "undefined" || !document.head) return;

  const cleanUrl = url && url.trim() ? url.trim() : null;
  const iconHref = cleanUrl || DEFAULT_FAVICON_PATH;
  const appleHref = cleanUrl || "/apple-icon.png";

  // Remove existing icon links so Chrome/Edge/Mobile immediately re-fetch and repaint the tab icon
  const existing = document.head.querySelectorAll(
    'link[rel~="icon"], link[rel="apple-touch-icon"], link[data-agendaku-dynamic-icon="1"]'
  );
  existing.forEach((node) => node.parentNode?.removeChild(node));

  replaceIconLink("icon", iconHref, "image/png", cleanUrl ? undefined : "192x192");
  replaceIconLink("shortcut icon", iconHref, "image/png");
  replaceIconLink("apple-touch-icon", appleHref, "image/png", cleanUrl ? undefined : "180x180");

  applyManifest(cleanUrl);
}

export function setStoredLogoUrl(url: string | null) {
  if (typeof window === "undefined") return;
  const cleanUrl = url && url.trim() ? url.trim() : null;
  try {
    if (cleanUrl) {
      window.localStorage.setItem(LOGO_STORAGE_KEY, cleanUrl);
    } else {
      window.localStorage.removeItem(LOGO_STORAGE_KEY);
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  applyFavicon(cleanUrl);
  window.dispatchEvent(
    new CustomEvent<{ url: string | null }>(LOGO_UPDATED_EVENT, {
      detail: { url: cleanUrl },
    })
  );
}

/**
 * Center-fits any uploaded image onto a 512x512 square PNG so Android/iOS PWA
 * always accepts it as an installable icon without stretching or rejection.
 */
export async function createSquareLogoPng(file: File, size = 512): Promise<File> {
  if (typeof document === "undefined") return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca gambar logo."));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const drawWidth = Math.round(img.naturalWidth * scale);
    const drawHeight = Math.round(img.naturalHeight * scale);
    const offsetX = Math.round((size - drawWidth) / 2);
    const offsetY = Math.round((size - drawHeight) / 2);

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) return file;

    return new File([blob], "app-logo.png", { type: "image/png" });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

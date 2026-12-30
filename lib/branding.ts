export const LOGO_STORAGE_KEY = "agendaku_custom_logo_url";
export const LOGO_UPDATED_EVENT = "agendaku-logo-updated";
export const DEFAULT_LOGO_PATH = "/logo-agendaku.png";
export const DEFAULT_FAVICON_PATH = "/icons/agendaku-192.png";

export function getStoredLogoUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(LOGO_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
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

export function applyFavicon(url: string | null) {
  if (typeof document === "undefined" || !document.head) return;

  const cleanUrl = url && url.trim() ? url.trim() : null;
  const iconHref = cleanUrl || DEFAULT_FAVICON_PATH;
  const appleHref = cleanUrl || "/apple-icon.png";

  // Remove existing icon links so Chrome/Edge immediately re-fetch and repaint the tab favicon
  const existing = document.head.querySelectorAll(
    'link[rel~="icon"], link[rel="apple-touch-icon"], link[data-agendaku-dynamic-icon="1"]'
  );
  existing.forEach((node) => node.parentNode?.removeChild(node));

  replaceIconLink("icon", iconHref, "image/png", cleanUrl ? undefined : "192x192");
  replaceIconLink("shortcut icon", iconHref, "image/png");
  replaceIconLink("apple-touch-icon", appleHref, "image/png", cleanUrl ? undefined : "180x180");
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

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

export function applyFavicon(url: string | null) {
  if (typeof document === "undefined") return;
  const href = url && url.trim() ? url.trim() : DEFAULT_FAVICON_PATH;
  const appleHref = url && url.trim() ? url.trim() : "/apple-icon.png";

  const updateLink = (rel: string, nextHref: string, type?: string) => {
    let links = Array.from(
      document.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`)
    );
    if (links.length === 0) {
      const link = document.createElement("link");
      link.rel = rel;
      if (type) link.type = type;
      document.head.appendChild(link);
      links = [link];
    }
    for (const link of links) {
      link.href = nextHref;
    }
  };

  updateLink("icon", href, url ? undefined : "image/png");
  updateLink("shortcut icon", href, url ? undefined : "image/png");
  updateLink("apple-touch-icon", appleHref);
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

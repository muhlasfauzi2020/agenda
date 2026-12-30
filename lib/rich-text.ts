const ALLOWED_TAGS = new Set([
  "p",
  "div",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "strike",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "blockquote",
  "span",
  "hr",
  "sub",
  "sup",
]);

const VOID_TAGS = new Set(["br", "hr"]);

const ALLOWED_ALIGN = new Set(["left", "center", "right", "justify"]);

const HTML_TAG_REGEX =
  /<\s*\/?\s*(p|div|br|b|strong|i|em|u|s|strike|ul|ol|li|h1|h2|h3|blockquote|span|hr|sub|sup)(\s[^>]*)?>/i;

export function isHtmlNotulen(value: string | null | undefined): boolean {
  if (!value) return false;
  return HTML_TAG_REGEX.test(value);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeStyle(rawStyle: string): string {
  const safeDecls: string[] = [];
  const parts = rawStyle.split(";");

  for (const part of parts) {
    const colonIdx = part.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = part.slice(0, colonIdx).trim().toLowerCase();
    const val = part.slice(colonIdx + 1).trim();
    if (!val) continue;

    // Reject potentially dangerous CSS values
    if (/expression|javascript|url\s*\(|@import|behavior/i.test(val)) continue;

    if (prop === "text-align" && ALLOWED_ALIGN.has(val.toLowerCase())) {
      safeDecls.push(`text-align: ${val.toLowerCase()}`);
    } else if (prop === "font-weight" && /^(normal|bold|bolder|lighter|[1-9]00)$/.test(val)) {
      safeDecls.push(`font-weight: ${val}`);
    } else if (prop === "font-style" && /^(normal|italic|oblique)$/.test(val)) {
      safeDecls.push(`font-style: ${val}`);
    } else if (prop === "text-decoration" && /^(none|underline|line-through|underline line-through)$/i.test(val)) {
      safeDecls.push(`text-decoration: ${val.toLowerCase()}`);
    } else if (
      prop === "text-transform" &&
      /^(none|uppercase|lowercase|capitalize)$/i.test(val)
    ) {
      safeDecls.push(`text-transform: ${val.toLowerCase()}`);
    } else if (
      prop === "line-height" &&
      /^(normal|\d+(\.\d+)?|\d+(\.\d+)?(px|rem|em|pt|%))$/.test(val)
    ) {
      safeDecls.push(`line-height: ${val}`);
    } else if (
      (prop === "margin-left" ||
        prop === "padding-left" ||
        prop === "margin-top" ||
        prop === "margin-bottom") &&
      /^\d+(\.\d+)?(px|rem|em|pt)$/.test(val)
    ) {
      safeDecls.push(`${prop}: ${val}`);
    }
  }

  return safeDecls.join("; ");
}

/**
 * Sanitizes HTML produced by the Notulen rich-text editor using a strict allowlist.
 * Works identically in browser and Node/SSR environments without extra dependencies.
 */
export function sanitizeNotulenHtml(input: string | null | undefined): string {
  if (!input) return "";

  // Drop dangerous container tags and their inner contents
  let html = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\s*(script|style|iframe|object|embed|noscript|svg|math)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|noscript|svg|math)[^>]*\/?\s*>/gi, "");

  // Normalize deprecated align attributes on block elements into style="text-align:..."
  html = html.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (fullMatch, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    const isClosing = fullMatch.startsWith("</");

    if (!ALLOWED_TAGS.has(tag)) {
      return "";
    }

    if (isClosing) {
      return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
    }

    if (VOID_TAGS.has(tag)) {
      return `<${tag} />`;
    }

    let safeStyle = "";
    const styleMatch = rawAttrs.match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (styleMatch) {
      const styleValue = styleMatch[1] ?? styleMatch[2] ?? styleMatch[3] ?? "";
      safeStyle = sanitizeStyle(styleValue);
    }

    if (!/text-align\s*:/i.test(safeStyle)) {
      const alignMatch = rawAttrs.match(/\balign\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const alignValue = (alignMatch?.[1] ?? alignMatch?.[2] ?? alignMatch?.[3] ?? "").trim().toLowerCase();
      if (ALLOWED_ALIGN.has(alignValue)) {
        safeStyle = safeStyle ? `${safeStyle}; text-align: ${alignValue}` : `text-align: ${alignValue}`;
      }
    }

    const attrs = safeStyle ? ` style="${escapeHtml(safeStyle)}"` : "";
    return `<${tag}${attrs}>`;
  });

  return html.trim();
}

export function isNotulenHtmlEmpty(html: string | null | undefined): boolean {
  if (!html) return true;
  const plain = html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
  return plain.length === 0;
}

export function plainTextToNotulenHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `<p>${escapeHtml(line)}</p>` : "<p><br /></p>"))
    .join("");
}

export function notulenToDisplayHtml(value: string | null | undefined): string {
  if (!value) return "";
  if (isHtmlNotulen(value)) {
    return sanitizeNotulenHtml(value);
  }
  return plainTextToNotulenHtml(value);
}

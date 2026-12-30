"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Indent,
  Italic,
  List,
  ListOrdered,
  Outdent,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from "lucide-react";
import {
  isHtmlNotulen,
  isNotulenHtmlEmpty,
  plainTextToNotulenHtml,
  sanitizeNotulenHtml,
} from "@/lib/rich-text";
import { formatNotulenRapat } from "@/lib/utils";

type ActiveFormats = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  insertUnorderedList: boolean;
  insertOrderedList: boolean;
  justifyLeft: boolean;
  justifyCenter: boolean;
  justifyRight: boolean;
  justifyFull: boolean;
  blockTag: string;
};

const DEFAULT_FORMATS: ActiveFormats = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  insertUnorderedList: false,
  insertOrderedList: false,
  justifyLeft: false,
  justifyCenter: false,
  justifyRight: false,
  justifyFull: false,
  blockTag: "p",
};

function toInitialHtml(value: string): string {
  if (!value) return "";
  if (isHtmlNotulen(value)) return sanitizeNotulenHtml(value);
  return plainTextToNotulenHtml(formatNotulenRapat(value));
}

export default function NotulenEditor({
  value,
  onChange,
  placeholder = "Ketik isi notulen di sini... Gunakan toolbar di atas untuk bold, miring, huruf besar/kecil, spasi paragraf, rata teks, penomoran, dan bullet.",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmittedRef = useRef<string>("");
  const [formats, setFormats] = useState<ActiveFormats>(DEFAULT_FORMATS);
  const [isEmpty, setIsEmpty] = useState(isNotulenHtmlEmpty(value));

  // Sync external value changes (e.g. initial load on Edit page) without resetting cursor while typing
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value === lastEmittedRef.current) return;

    const nextHtml = toInitialHtml(value);
    if (el.innerHTML !== nextHtml) {
      el.innerHTML = nextHtml;
    }
    lastEmittedRef.current = value;
    setIsEmpty(isNotulenHtmlEmpty(nextHtml));
  }, [value]);

  function readActiveFormats() {
    const el = editorRef.current;
    if (!el || typeof document === "undefined") return;
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0 || !el.contains(selection.anchorNode)) {
      return;
    }

    try {
      const rawBlock = String(document.queryCommandValue("formatBlock") || "p")
        .replace(/[<>]/g, "")
        .toLowerCase();
      setFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strikeThrough: document.queryCommandState("strikeThrough"),
        insertUnorderedList: document.queryCommandState("insertUnorderedList"),
        insertOrderedList: document.queryCommandState("insertOrderedList"),
        justifyLeft: document.queryCommandState("justifyLeft"),
        justifyCenter: document.queryCommandState("justifyCenter"),
        justifyRight: document.queryCommandState("justifyRight"),
        justifyFull: document.queryCommandState("justifyFull"),
        blockTag: ["h2", "h3", "blockquote"].includes(rawBlock) ? rawBlock : "p",
      });
    } catch {
      // Ignore unsupported queryCommandState calls in older browsers
    }
  }

  useEffect(() => {
    document.addEventListener("selectionchange", readActiveFormats);
    return () => document.removeEventListener("selectionchange", readActiveFormats);
  }, []);

  function emitChange() {
    const el = editorRef.current;
    if (!el) return;
    const rawHtml = el.innerHTML;
    const empty = isNotulenHtmlEmpty(rawHtml);
    setIsEmpty(empty);
    const cleaned = empty ? "" : sanitizeNotulenHtml(rawHtml);
    lastEmittedRef.current = cleaned;
    onChange(cleaned);
    readActiveFormats();
  }

  function exec(command: string, commandValue?: string) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  }

  function handleBlockChange(tag: string) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand("formatBlock", false, `<${tag}>`);
    emitChange();
  }

  function applyTextCase(mode: "uppercase" | "lowercase" | "title" | "sentence") {
    const el = editorRef.current;
    if (!el) return;
    el.focus();

    const transform = (text: string) => {
      if (mode === "uppercase") return text.toUpperCase();
      if (mode === "lowercase") return text.toLowerCase();
      if (mode === "title") {
        return text
          .toLowerCase()
          .replace(/(^|[\s([{"'-])([a-zà-öø-ÿ])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
      }
      // sentence case
      return text
        .toLowerCase()
        .replace(/(^\s*|[.!?]\s+)([a-zà-öø-ÿ])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
    };

    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed || !el.contains(selection.anchorNode)) {
      return;
    }

    const selectedText = selection.toString();
    if (!selectedText) return;
    document.execCommand("insertText", false, transform(selectedText));
    emitChange();
  }

  function getSelectedBlocks(): HTMLElement[] {
    const el = editorRef.current;
    if (!el) return [];

    const blockTags = new Set(["P", "DIV", "H1", "H2", "H3", "LI", "BLOCKQUOTE"]);
    const selection = document.getSelection();

    if (selection && selection.rangeCount > 0 && el.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0);
      const allBlocks = Array.from(el.querySelectorAll<HTMLElement>("p, div, h1, h2, h3, li, blockquote"));
      const matched = allBlocks.filter((block) => range.intersectsNode(block));
      if (matched.length > 0) return matched;

      let node: Node | null = selection.anchorNode;
      while (node && node !== el) {
        if (node instanceof HTMLElement && blockTags.has(node.tagName)) {
          return [node];
        }
        node = node.parentNode;
      }
    }

    const topBlocks = Array.from(el.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement && blockTags.has(child.tagName)
    );
    return topBlocks.length > 0 ? topBlocks : [el];
  }

  function handleSpacingChange(value: string) {
    const el = editorRef.current;
    if (!el || !value) return;
    el.focus();

    const blocks = getSelectedBlocks();
    if (value.startsWith("lh:")) {
      const lh = value.slice(3);
      blocks.forEach((block) => {
        if (block !== el) block.style.lineHeight = lh;
      });
    } else if (value.startsWith("mb:")) {
      const mb = value.slice(3);
      blocks.forEach((block) => {
        if (block !== el) block.style.marginBottom = mb;
      });
    }

    emitChange();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      exec(e.shiftKey ? "outdent" : "indent");
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const htmlData = e.clipboardData.getData("text/html");
    if (htmlData) {
      e.preventDefault();
      const safe = sanitizeNotulenHtml(htmlData);
      if (safe) {
        document.execCommand("insertHTML", false, safe);
        emitChange();
      }
      return;
    }

    const plainText = e.clipboardData.getData("text/plain");
    if (plainText) {
      e.preventDefault();
      const formatted = plainTextToNotulenHtml(plainText);
      document.execCommand("insertHTML", false, formatted);
      emitChange();
    }
  }

  return (
    <div className="rounded-xl border border-surface-200 bg-white overflow-hidden focus-within:border-primary-300 focus-within:ring-2 focus-within:ring-primary-100 transition-colors">
      {/* Toolbar */}
      <div
        role="toolbar"
        aria-label="Format teks notulen rapat"
        className="flex flex-wrap items-center gap-1 border-b border-surface-200 bg-surface-50 px-2 py-1.5"
      >
        {/* Undo / Redo */}
        <ToolbarButton title="Urungkan (Ctrl+Z)" onClick={() => exec("undo")}>
          <Undo2 className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Ulangi (Ctrl+Y)" onClick={() => exec("redo")}>
          <Redo2 className="w-3.5 h-3.5" />
        </ToolbarButton>

        <Divider />

        {/* Block Style */}
        <select
          aria-label="Gaya paragraf"
          value={formats.blockTag}
          onChange={(e) => handleBlockChange(e.target.value)}
          className="h-7 rounded-lg border border-surface-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-primary-300"
        >
          <option value="p">Paragraf</option>
          <option value="h2">Judul</option>
          <option value="h3">Subjudul</option>
          <option value="blockquote">Kutipan</option>
        </select>

        <Divider />

        {/* Text formatting */}
        <ToolbarButton
          title="Tebal / Bold (Ctrl+B)"
          active={formats.bold}
          onClick={() => exec("bold")}
        >
          <Bold className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Miring / Italic (Ctrl+I)"
          active={formats.italic}
          onClick={() => exec("italic")}
        >
          <Italic className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Garis bawah / Underline (Ctrl+U)"
          active={formats.underline}
          onClick={() => exec("underline")}
        >
          <Underline className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Coret / Strikethrough"
          active={formats.strikeThrough}
          onClick={() => exec("strikeThrough")}
        >
          <Strikethrough className="w-3.5 h-3.5" />
        </ToolbarButton>

        <Divider />

        {/* Alignment */}
        <ToolbarButton
          title="Rata kiri"
          active={formats.justifyLeft}
          onClick={() => exec("justifyLeft")}
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Rata tengah"
          active={formats.justifyCenter}
          onClick={() => exec("justifyCenter")}
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Rata kanan"
          active={formats.justifyRight}
          onClick={() => exec("justifyRight")}
        >
          <AlignRight className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Rata kanan-kiri (Justify)"
          active={formats.justifyFull}
          onClick={() => exec("justifyFull")}
        >
          <AlignJustify className="w-3.5 h-3.5" />
        </ToolbarButton>

        <Divider />

        {/* Lists & Indentation */}
        <ToolbarButton
          title="Bullet list"
          active={formats.insertUnorderedList}
          onClick={() => exec("insertUnorderedList")}
        >
          <List className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Penomoran otomatis"
          active={formats.insertOrderedList}
          onClick={() => exec("insertOrderedList")}
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Kurangi indentasi (Shift+Tab)" onClick={() => exec("outdent")}>
          <Outdent className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Tambah indentasi (Tab)" onClick={() => exec("indent")}>
          <Indent className="w-3.5 h-3.5" />
        </ToolbarButton>

        <Divider />

        {/* Case transform */}
        <select
          aria-label="Format huruf besar atau kecil"
          title="Ubah huruf besar / kecil pada teks yang diblok"
          defaultValue=""
          onChange={(e) => {
            const val = e.target.value as "uppercase" | "lowercase" | "title" | "sentence" | "";
            if (val) applyTextCase(val);
            e.target.value = "";
          }}
          className="h-7 rounded-lg border border-surface-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-primary-300"
        >
          <option value="" disabled>
            Aa
          </option>
          <option value="uppercase">HURUF BESAR</option>
          <option value="lowercase">huruf kecil</option>
          <option value="title">Kapital Awal Kata</option>
          <option value="sentence">Awal kalimat</option>
        </select>

        {/* Line & paragraph spacing */}
        <select
          aria-label="Spasi paragraf"
          title="Atur spasi baris dan jarak antar paragraf"
          defaultValue=""
          onChange={(e) => {
            const val = e.target.value;
            if (val) handleSpacingChange(val);
            e.target.value = "";
          }}
          className="h-7 rounded-lg border border-surface-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-primary-300"
        >
          <option value="" disabled>
            Spasi
          </option>
          <option value="lh:1">Baris 1.0</option>
          <option value="lh:1.15">Baris 1.15</option>
          <option value="lh:1.5">Baris 1.5</option>
          <option value="lh:2">Baris 2.0</option>
          <option value="mb:0px">Paragraf 0 pt</option>
          <option value="mb:6px">Paragraf 6 pt</option>
          <option value="mb:12px">Paragraf 12 pt</option>
          <option value="mb:18px">Paragraf 18 pt</option>
        </select>

        <Divider />

        {/* Blockquote & Clear formatting */}
        <ToolbarButton
          title="Kutipan"
          active={formats.blockTag === "blockquote"}
          onClick={() => handleBlockChange(formats.blockTag === "blockquote" ? "p" : "blockquote")}
        >
          <Quote className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Hapus format teks" onClick={() => exec("removeFormat")}>
          <RemoveFormatting className="w-3.5 h-3.5" />
        </ToolbarButton>
      </div>

      {/* Editable document area */}
      <div className="relative">
        {isEmpty && (
          <p className="pointer-events-none select-none absolute top-3 left-3.5 right-3.5 text-sm text-slate-400">
            {placeholder}
          </p>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Isi notulen rapat"
          onInput={emitChange}
          onKeyUp={readActiveFormats}
          onMouseUp={readActiveFormats}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          className="notulen-content min-h-[260px] max-h-[600px] resize-y overflow-y-auto px-3.5 py-3 text-sm leading-relaxed text-slate-800 outline-none"
        />
      </div>
    </div>
  );
}

function ToolbarButton({
  title,
  active = false,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onMouseDown={(e) => {
        // Keep text selection in contentEditable when clicking toolbar buttons
        e.preventDefault();
      }}
      onClick={onClick}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
        active
          ? "bg-primary-500 text-white shadow-sm"
          : "text-slate-600 hover:bg-white hover:text-slate-900"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-surface-200" />;
}

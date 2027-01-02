"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ZoomIn,
  ZoomOut,
} from "@/components/AppIcon";
import { base64ToUint8, loadOfflineNoteEncrypted } from "@/lib/offlineNotesVault";

interface ProtectedPdfCanvasViewerProps {
  noteId: string;
  userScope: string;
  watermarkLabel: string;
  onLoadedBytes?: (bytes: Uint8Array, totalPages: number) => void;
}

/**
 * Page-by-page protected HTML5 Canvas PDF renderer (pdfjs-dist).
 * Renders every original diagram, illustration, and formula sharply at devicePixelRatio,
 * bakes the student's diagonal watermark directly onto the canvas pixels, and never exposes
 * a browser download or print toolbar. Works both online and offline (from IndexedDB vault).
 */
export default function ProtectedPdfCanvasViewer({
  noteId,
  userScope,
  watermarkLabel,
  onLoadedBytes,
}: ProtectedPdfCanvasViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<unknown>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.25);
  const [sourceMode, setSourceMode] = useState<"online" | "offline">("online");

  // Load PDF bytes (offline encrypted vault first if saved, else protected server stream)
  useEffect(() => {
    let cancelled = false;

    async function loadPdf() {
      setLoading(true);
      setError(null);
      try {
        let bytes: Uint8Array | null = null;

        try {
          const cached = await loadOfflineNoteEncrypted(userScope, noteId);
          if (cached?.pdfBase64) {
            bytes = base64ToUint8(cached.pdfBase64);
            if (!cancelled) setSourceMode("offline");
          }
        } catch {
          // Fallback to online stream if IndexedDB unavailable
        }

        if (!bytes) {
          const res = await fetch(`/api/student/notes/${noteId}/file`, {
            cache: "no-store",
            credentials: "same-origin",
          });
          if (!res.ok) {
            throw new Error("امکان دریافت امن فایل PDF وجود ندارد.");
          }
          const buf = await res.arrayBuffer();
          bytes = new Uint8Array(buf);
          if (!cancelled) setSourceMode("online");
        }

        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();

        // Pass a copy so pdfjs worker transfer does not detach the original buffer
        const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
        if (cancelled) return;

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setPageNum(1);
        onLoadedBytes?.(bytes, doc.numPages);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "خطا در بارگذاری نمایشگر امن PDF. اتصال اینترنت را بررسی کنید."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadPdf();
    return () => {
      cancelled = true;
    };
  }, [noteId, userScope, onLoadedBytes]);

  // Render active page + bake diagonal student watermark onto canvas pixels
  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const doc = pdfDocRef.current as any;
      const canvas = canvasRef.current;
      if (!doc || !canvas || numPages === 0) return;

      try {
        const page = await doc.getPage(pageNum);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (cancelled) return;

        // Paint subtle diagonal watermark directly into the rendered canvas pixels
        ctx.save();
        ctx.globalAlpha = 0.11;
        ctx.fillStyle = "#0E3B2E";
        ctx.font = "700 15px sans-serif";
        ctx.textAlign = "center";
        ctx.rotate(-Math.PI / 6);
        const text = `${watermarkLabel} · دانشگاه علوم پزشکی قم`;
        for (let y = -viewport.height; y < viewport.height * 2; y += 170) {
          for (let x = -viewport.width; x < viewport.width * 2; x += 340) {
            ctx.fillText(text, x, y);
          }
        }
        ctx.restore();
      } catch {
        // Ignore transient render cancellations on rapid page turns
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [pageNum, numPages, scale, watermarkLabel]);

  if (loading) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-recessed/50 p-6 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-brand" aria-hidden="true" />
        <p className="text-xs font-bold text-muted">در حال آماده‌سازی صفحات امن جزوه...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-amber/45 bg-paper p-6 text-center">
        <AlertCircle className="h-6 w-6 text-amber" aria-hidden="true" />
        <p className="text-xs font-bold text-ink">{error}</p>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="no-print space-y-3 select-none"
    >
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-recessed px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            aria-label="صفحه قبلی"
            className="cascade-press inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="px-2 text-xs font-extrabold text-ink">
            صفحه {pageNum.toLocaleString("fa-IR")} از {numPages.toLocaleString("fa-IR")}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            aria-label="صفحه بعدی"
            className="cascade-press inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-muted sm:inline-block">
            {sourceMode === "offline" ? "حالت آفلاین امن" : "نمایش آنلاین امن"}
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.2).toFixed(2))))}
            aria-label="کوچک‌نمایی"
            className="cascade-press inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.2).toFixed(2))))}
            aria-label="بزرگ‌نمایی"
            className="cascade-press inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Protected Canvas Stage */}
      <div className="flex max-h-[75vh] justify-center overflow-auto rounded-2xl border border-line bg-[#141C17]/95 p-3 shadow-inner">
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => e.preventDefault()}
          className="max-w-full rounded-lg shadow-lg"
        />
      </div>
    </div>
  );
}

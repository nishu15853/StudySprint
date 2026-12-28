import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Loader2 } from 'lucide-react';
import { getDocument, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface PdfPagePreviewProps {
  fileData: ArrayBuffer | null;
  fileName: string | null;
  pageNumber: number;
  pageCount: number;
  onPageChange: (nextPage: number) => void;
}

export function PdfPagePreview({
  fileData,
  fileName,
  pageNumber,
  pageCount,
  onPageChange,
}: PdfPagePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileData) {
      setPdfDoc(null);
      return;
    }

    let cancelled = false;
    let activeDoc: PDFDocumentProxy | null = null;
    setLoadingDoc(true);
    setRenderError(null);

    const copy = fileData.slice(0);
    const task = getDocument({ data: new Uint8Array(copy) });
    task.promise
      .then((doc) => {
        if (cancelled) {
          void task.destroy();
          return;
        }
        activeDoc = doc;
        setPdfDoc(doc);
      })
      .catch((err) => {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Unable to preview this PDF.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
      if (activeDoc) {
        void activeDoc.cleanup();
      }
      void task.destroy();
    };
  }, [fileData]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    const safePage = Math.max(1, Math.min(pageNumber, pdfDoc.numPages));
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    setRenderingPage(true);
    setRenderError(null);

    void pdfDoc
      .getPage(safePage)
      .then(async (page) => {
        if (cancelled || !canvasRef.current) return;
        const containerWidth = containerRef.current?.clientWidth
          ? Math.max(240, containerRef.current.clientWidth - 24)
          : 440;
        const unscaled = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssScale = containerWidth / unscaled.width;
        const viewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });
        await renderTask.promise;
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'RenderingCancelledException') return;
        setRenderError(err instanceof Error ? err.message : 'Failed to render PDF page.');
      })
      .finally(() => {
        if (!cancelled) setRenderingPage(false);
      });

    return () => {
      cancelled = true;
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, pageNumber]);

  const effectiveTotal = pdfDoc?.numPages ?? pageCount;

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--surface-subtle)]/50 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-[#6C5CE7]" aria-hidden="true" />
          <span className="truncate text-xs font-semibold text-[var(--text-main)]">
            {fileName ?? 'Original PDF'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
            aria-label="Previous PDF page"
            className="h-7 w-7 px-0"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="min-w-[54px] text-center text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
            {pageNumber} / {effectiveTotal || 1}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={pageNumber >= effectiveTotal}
            onClick={() => onPageChange(Math.min(effectiveTotal, pageNumber + 1))}
            aria-label="Next PDF page"
            className="h-7 w-7 px-0"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative flex max-h-[70vh] min-h-[360px] flex-col items-center overflow-auto bg-slate-100/80 p-3"
      >
        {(loadingDoc || renderingPage) && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] shadow-xs">
              <Loader2 className="h-3 w-3 animate-spin text-[#6C5CE7]" aria-hidden="true" />
              Rendering page {pageNumber}…
            </span>
          </div>
        )}

        {renderError ? (
          <p className="py-12 text-center text-xs text-rose-600">{renderError}</p>
        ) : (
          <canvas
            ref={canvasRef}
            className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200"
            aria-label={`Preview of PDF page ${pageNumber}`}
          />
        )}
      </div>
    </Card>
  );
}

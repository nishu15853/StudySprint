import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import type {
  StructuredPdfItem,
  StructuredPdfLine,
  StructuredPdfPage,
  StructuredPdfSegment,
} from '@/types/syllabus';

// Configure PDF.js worker locally (no external CDN uploads or network requests)
GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface PdfExtractionResult {
  text: string;
  pages: string[];
  structuredPages: StructuredPdfPage[];
  pageCount: number;
  isLikelyScanned: boolean;
}

export interface FontStyleInfo {
  bold: boolean;
  italic: boolean;
  family?: string;
}

export function validatePdfFile(file: File): string | null {
  const nameLower = file.name.toLowerCase();
  const isPdfType = file.type === 'application/pdf' || nameLower.endsWith('.pdf');
  if (!isPdfType) {
    return 'Invalid file type. Please select a PDF file (.pdf).';
  }
  if (file.size === 0) {
    return 'The selected PDF file is empty.';
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return 'PDF file exceeds the 10 MB size limit. Please upload a smaller digital PDF or paste the syllabus text.';
  }
  return null;
}

function inferStyleFromName(fontName: string): FontStyleInfo {
  const lower = fontName.toLowerCase();
  return {
    bold: /bold|demi|semi|black|heavy|extrabold|semibold|\b[a-z]+b\b/.test(lower),
    italic: /italic|oblique/.test(lower),
  };
}

/**
 * Sorts raw PDF text items into top-to-bottom, left-to-right visual reading order
 * and clusters them into structured lines preserving font size, bold/italic weight,
 * column segment gaps, vertical spacing, and top/bottom band flags.
 */
export function reconstructStructuredLines(
  rawItems: StructuredPdfItem[],
  pageNumber: number,
  pageWidth: number,
  pageHeight: number,
): StructuredPdfLine[] {
  const visible = rawItems.filter((item) => item.str.trim().length > 0);
  if (visible.length === 0) return [];

  // Cluster items onto visual rows first using vertical baseline tolerance
  const sortedByY = [...visible].sort((a, b) => b.y - a.y || a.x - b.x);
  const rowClusters: StructuredPdfItem[][] = [];

  for (const item of sortedByY) {
    const lastRow = rowClusters[rowClusters.length - 1];
    if (!lastRow) {
      rowClusters.push([item]);
      continue;
    }
    const rowRefY = lastRow[0].y;
    const refSize = Math.min(lastRow[0].fontSize || 10, item.fontSize || 10);
    const tolerance = Math.max(2.5, refSize * 0.35);

    if (Math.abs(item.y - rowRefY) <= tolerance) {
      lastRow.push(item);
    } else {
      rowClusters.push([item]);
    }
  }

  const lines: StructuredPdfLine[] = [];
  let prevY: number | null = null;

  for (const row of rowClusters) {
    row.sort((a, b) => a.x - b.x);

    const segments: StructuredPdfSegment[] = [];
    for (const item of row) {
      const text = item.str.replace(/\s+/g, ' ');
      const endX = item.x + Math.max(item.width, 0);
      const lastSeg = segments[segments.length - 1];

      if (!lastSeg) {
        segments.push({
          text,
          x: item.x,
          endX,
          fontSize: item.fontSize,
          bold: item.bold,
          italic: item.italic,
        });
        continue;
      }

      const gap = item.x - lastSeg.endX;
      const charWidth =
        lastSeg.text.length > 0
          ? Math.max(2, (lastSeg.endX - lastSeg.x) / lastSeg.text.length)
          : lastSeg.fontSize * 0.5;
      const isColumnGap = gap > Math.max(charWidth * 2.6, item.fontSize * 1.15);
      const isStyleChange =
        lastSeg.bold !== item.bold ||
        lastSeg.italic !== item.italic ||
        Math.abs(lastSeg.fontSize - item.fontSize) > 1.5;

      if (isColumnGap || isStyleChange) {
        segments.push({
          text,
          x: item.x,
          endX,
          fontSize: item.fontSize,
          bold: item.bold,
          italic: item.italic,
        });
      } else {
        const needsSpace =
          gap > Math.max(charWidth * 0.28, 1.4) &&
          !lastSeg.text.endsWith(' ') &&
          !text.startsWith(' ');
        lastSeg.text += (needsSpace ? ' ' : '') + text;
        lastSeg.endX = Math.max(lastSeg.endX, endX);
        lastSeg.fontSize = Math.max(lastSeg.fontSize, item.fontSize);
      }
    }

    // Build readable line text preserving spacing between segments
    let lineText = '';
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      const segTrim = seg.text.trim();
      if (!segTrim) continue;
      if (i > 0 && lineText) {
        const prevSeg = segments[i - 1];
        const gap = seg.x - prevSeg.endX;
        const avgSize = (prevSeg.fontSize + seg.fontSize) / 2 || 10;
        if (gap > avgSize * 0.18 || (!/[([{-]$/.test(lineText) && !/^[),.;:!?\]}]/.test(segTrim))) {
          lineText += ' ';
        }
      }
      lineText += segTrim;
    }

    lineText = lineText.replace(/\s+/g, ' ').trim();
    if (!lineText) continue;

    // Weight font size and boldness by alphanumeric character count
    let totalChars = 0;
    let boldChars = 0;
    let italicChars = 0;
    let weightedFontSize = 0;
    let maxFontSize = 0;

    for (const seg of segments) {
      const alnum = seg.text.replace(/[^A-Za-z0-9]/g, '');
      const weight = alnum.length > 0 ? alnum.length : seg.text.trim().length;
      if (weight <= 0) continue;
      totalChars += weight;
      if (seg.bold) boldChars += weight;
      if (seg.italic) italicChars += weight;
      weightedFontSize += seg.fontSize * weight;
      if (seg.fontSize > maxFontSize) maxFontSize = seg.fontSize;
    }

    const avgY = row.reduce((sum, item) => sum + item.y, 0) / row.length;
    const minX = row[0].x;
    const maxEndX = Math.max(...row.map((item) => item.x + Math.max(item.width, 0)));
    const avgFontSize = totalChars > 0 ? weightedFontSize / totalChars : row[0].fontSize;

    lines.push({
      pageNumber,
      y: Math.round(avgY * 10) / 10,
      x: Math.round(minX * 10) / 10,
      endX: Math.round(maxEndX * 10) / 10,
      text: lineText,
      fontSize: Math.round(avgFontSize * 10) / 10,
      maxFontSize: Math.round(maxFontSize * 10) / 10,
      bold: totalChars > 0 && boldChars / totalChars >= 0.65,
      allBold: totalChars > 0 && boldChars / totalChars >= 0.9,
      italic: totalChars > 0 && italicChars / totalChars >= 0.65,
      segments,
      gapBefore: prevY !== null ? Math.round((prevY - avgY) * 10) / 10 : 0,
      pageHeight,
      pageWidth,
      isTopBand: pageHeight > 0 && avgY >= pageHeight * 0.91,
      isBottomBand: pageHeight > 0 && avgY <= pageHeight * 0.08,
    });

    prevY = avgY;
  }

  return lines;
}

function getPageFontMap(
  page: {
    commonObjs: { get: (id: string) => unknown; has?: (id: string) => boolean };
  },
  textItems: TextItem[],
  styles: Record<string, { fontFamily?: string }>,
): Map<string, FontStyleInfo> {
  const map = new Map<string, FontStyleInfo>();
  const uniqueNames = new Set(textItems.map((i) => i.fontName).filter(Boolean));

  for (const fontName of uniqueNames) {
    let bold = false;
    let italic = false;
    let family = styles[fontName]?.fontFamily;

    try {
      const obj = page.commonObjs.get(fontName) as
        | { bold?: boolean; italic?: boolean; black?: boolean; name?: string }
        | undefined;
      if (obj) {
        if (typeof obj.bold === 'boolean') bold = obj.bold || Boolean(obj.black);
        if (typeof obj.italic === 'boolean') italic = obj.italic;
        if (!bold && !italic && typeof obj.name === 'string') {
          const inferred = inferStyleFromName(obj.name);
          bold = inferred.bold;
          italic = inferred.italic;
        }
        if (typeof obj.name === 'string' && !family) family = obj.name;
      }
    } catch {
      const inferred = inferStyleFromName(fontName);
      bold = inferred.bold;
      italic = inferred.italic;
    }

    map.set(fontName, { bold, italic, family });
  }

  return map;
}

export async function extractTextFromPdf(file: File): Promise<PdfExtractionResult> {
  const validationError = validatePdfFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const structuredPages: StructuredPdfPage[] = [];
  const pages: string[] = [];
  let totalNonWhitespace = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });

    // Trigger font loading into commonObjs so bold/italic flags are populated
    try {
      await page.getOperatorList();
    } catch {
      // Proceed even if operator list inspection fails on unusual PDFs
    }

    const textContent = await page.getTextContent({ includeMarkedContent: false });
    const textItems = textContent.items.filter(
      (item): item is TextItem => 'str' in item && typeof item.str === 'string',
    );
    const styles = (textContent.styles ?? {}) as Record<string, { fontFamily?: string }>;
    const fontMap = getPageFontMap(page, textItems, styles);

    const structuredItems: StructuredPdfItem[] = textItems.map((item) => {
      const t = item.transform ?? [1, 0, 0, 1, 0, 0];
      const fontSize = Math.max(
        Math.hypot(t[0] ?? 0, t[1] ?? 0),
        Math.hypot(t[2] ?? 0, t[3] ?? 0),
        Math.abs(item.height ?? 0),
      );
      const style = fontMap.get(item.fontName) ?? inferStyleFromName(item.fontName ?? '');
      return {
        str: item.str,
        x: t[4] ?? 0,
        y: t[5] ?? 0,
        width: item.width ?? 0,
        height: item.height ?? fontSize,
        fontSize: Math.round(fontSize * 10) / 10,
        fontName: item.fontName ?? '',
        bold: style.bold,
        italic: style.italic,
        hasEOL: Boolean(item.hasEOL),
      };
    });

    const lines = reconstructStructuredLines(
      structuredItems,
      pageNum,
      viewport.width,
      viewport.height,
    );
    const rawText = lines.map((line) => line.text).join('\n');

    structuredPages.push({
      pageNumber: pageNum,
      width: viewport.width,
      height: viewport.height,
      lines,
      rawText,
    });
    pages.push(rawText);
    totalNonWhitespace += rawText.replace(/\s+/g, '').length;
  }

  const isLikelyScanned = totalNonWhitespace < 30;

  return {
    text: pages.join('\n\n'),
    pages,
    structuredPages,
    pageCount: pdf.numPages,
    isLikelyScanned,
  };
}

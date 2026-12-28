export interface StructuredPdfItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  bold: boolean;
  italic: boolean;
  hasEOL: boolean;
}

export interface StructuredPdfSegment {
  text: string;
  x: number;
  endX: number;
  fontSize: number;
  bold: boolean;
  italic: boolean;
}

export interface StructuredPdfLine {
  pageNumber: number;
  y: number;
  x: number;
  endX: number;
  text: string;
  fontSize: number;
  maxFontSize: number;
  bold: boolean;
  allBold: boolean;
  italic: boolean;
  segments: StructuredPdfSegment[];
  gapBefore: number;
  pageHeight: number;
  pageWidth: number;
  isTopBand: boolean;
  isBottomBand: boolean;
}

export interface StructuredPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  lines: StructuredPdfLine[];
  rawText: string;
}

export interface ParsedSubtopic {
  id: string;
  title: string;
  sourcePage?: number;
}

export interface ParsedTopic {
  id: string;
  title: string;
  originalDescription: string;
  subtopics: ParsedSubtopic[];
  sourcePage?: number;
  reviewRequired: boolean;
  reviewReason?: string;
}

export interface ParsedUnit {
  id: string;
  number: string;
  title: string;
  hours?: number;
  sourcePage?: number;
  topics: ParsedTopic[];
  reviewRequired: boolean;
}

export interface ParsedSubject {
  id: string;
  name: string;
  code: string;
  university?: string;
  degree?: string;
  semester?: string;
  courseCategory?: string;
  credits?: number;
  ltp?: string;
  totalHours?: number;
  description?: string;
  sourcePages: number[];
  units: ParsedUnit[];
  reviewRequired: boolean;
  selected: boolean;
}

export interface SyllabusDocument {
  university?: string;
  degree?: string;
  semester?: string;
  subjects: ParsedSubject[];
  warnings: string[];
  removedHeaders: string[];
  pageCount: number;
  provider: string;
}

export interface SyllabusParseInput {
  rawText: string;
  pages?: string[];
  structuredPages?: StructuredPdfPage[];
}

/**
 * Provider contract so an optional AI-backed syllabus extractor can be plugged in
 * later without changing the import UI or persistence layer.
 * Implementations must never send user documents externally without explicit consent.
 */
export interface SyllabusParserProvider {
  readonly id: string;
  readonly name: string;
  readonly requiresNetwork: boolean;
  parse(input: SyllabusParseInput): Promise<SyllabusDocument> | SyllabusDocument;
}


import type { ParsedSyllabusResult, SyllabusTopic, SyllabusUnit } from '@/types/subject';
import type {
  ParsedSubject,
  ParsedSubtopic,
  ParsedTopic,
  ParsedUnit,
  StructuredPdfLine,
  StructuredPdfPage,
  SyllabusDocument,
  SyllabusParseInput,
  SyllabusParserProvider,
} from '@/types/syllabus';

function makeLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Matches UNIT I, UNIT II, UNIT-1, UNIT: 1, Chapter 2, CHAPTER III, Module 4, etc.
// Also captures trailing hours/lectures/periods when present on the same visual line.
const UNIT_HEADING_REGEX =
  /^\s*(UNIT|CHAPTER|MODULE)\s*(?:[-:\s]+)\s*([IVXLCDM]+|\d+)\b\s*(?:[-–—:.]+\s*)?(.*)$/i;

const UNIT_HOURS_TRAILING_REGEX =
  /\s*(?:\(\s*)?(\d+(?:\.\d+)?)\s*(?:hrs?|hours?|lectures?|periods?)(?:\s*\))?\s*$/i;

const SUBJECT_META_REGEX =
  /^\s*(?:subject(?:\s*name)?|course(?:\s*(?:name|title))?|paper(?:\s*name)?)\s*[:\-–—]\s*(.+)$/i;

const CODE_META_REGEX =
  /^\s*(?:subject\s*code|course\s*code|paper\s*code|code)\s*[:\-–—]\s*([A-Z0-9][A-Z0-9\s\-/]{1,28})$/i;

const SEMESTER_META_REGEX =
  /^\s*(?:semester|sem)\s*[:\-–—]?\s*([IVXLCDM]+|\d+(?:st|nd|rd|th)?(?:\s*sem(?:ester)?)?|[A-Za-z0-9\s]{1,20})$/i;

const UNIVERSITY_META_REGEX =
  /^\s*(?:university|institute|college)\s*[:\-–—]\s*(.+)$/i;

const DEGREE_META_REGEX =
  /^\s*(?:degree|program(?:me)?|branch)\s*[:\-–—]\s*(.+)$/i;

const CREDITS_META_REGEX =
  /\b(?:credits?\s*[:\-]?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*credits?)\b/i;

const TOTAL_HOURS_META_REGEX =
  /\b(?:total\s*)?(?:teaching\s*)?(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|lectures?)\b/i;

const LTP_META_REGEX =
  /\bL\s*[-–]\s*T\s*[-–]\s*P\s*[:\-]?\s*(\d+\s*[-–]\s*\d+\s*[-–]\s*\d+)\b/i;

const COURSE_CODE_INLINE_REGEX = /\b([A-Z]{2,5}[-\s]?\d{3,4}[A-Z]?)\b/;

const COURSE_CATEGORY_TOKEN_REGEX =
  /^(?:DCC|AEC|SEC|VAC|DSE|GE|CORE|ELECTIVE|PEC|OEC|BSC|ESC|HSMC|MC|PCC|PC|OE|PE|LAB)$/i;

const DEGREE_INLINE_REGEX =
  /\b((?:B\.?\s*Tech|M\.?\s*Tech|B\.?\s*E\.?|M\.?\s*E\.?|B\.?\s*Sc|M\.?\s*Sc|BCA|MCA|BBA|MBA|B\.?\s*Com|B\.?\s*A\.?)(?:\s+[A-Z]{2,6})?)\b/i;

const SEMESTER_INLINE_REGEX = /\b(?:SEMESTER|SEM)\s*[:\-–—]?\s*([IVXLCDM]+|\d{1,2})\b/i;

const PAGE_NUMBER_REGEX =
  /^\s*(?:page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|[-–—]?\s*0?\d+\s*(?:\/\s*0?\d+)?\s*[-–—]?)\s*$/i;

const FOOTER_WITH_PAGE_NUM_REGEX = /\b0?\d{1,3}\s*\/\s*0?\d{1,3}\s*$/;

const INDEX_HEADING_REGEX =
  /^\s*(?:course\s+index|table\s+of\s+contents|contents|syllabus\s+index|departmental\s+elective\s+options)\s*$/i;

const FOOTNOTE_PREFIX_REGEX =
  /^\s*(?:note\s*[:\-]|the\s+course\s+sheet|l-t-p\s+denotes|a\s+dash\s+indicates|select\s+a\s+numbered|text\s*books?\s*[:\-]|reference\s*books?\s*[:\-]|references\s*[:\-]|course\s+outcomes?\s*[:\-]|suggested\s+readings?\s*[:\-])/i;

const BULLET_PREFIX_REGEX = /^\s*(?:[•●▪▸►◦‣*\-–—]|\(?(?:\d+|[a-z]|[ivx]+)\)[.)]|\d+\.)\s+/i;

const HOURS_SUFFIX_REGEX = /\s*\(\s*\d+\s*(?:hrs?|hours?|lectures?|periods?)\s*\)\s*$/i;

const ROMAN_MAP: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

export function romanToNumber(roman: string): number | null {
  const clean = roman.toUpperCase().trim();
  if (/^\d+$/.test(clean)) return Number.parseInt(clean, 10);
  if (!/^[IVXLCDM]+$/.test(clean)) return null;
  let total = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const cur = ROMAN_MAP[clean[i]];
    const next = ROMAN_MAP[clean[i + 1]] ?? 0;
    if (cur < next) total -= cur;
    else total += cur;
  }
  return total > 0 ? total : null;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function cleanTopicText(raw: string): string {
  return normalizeWhitespace(raw)
    .replace(BULLET_PREFIX_REGEX, '')
    .replace(HOURS_SUFFIX_REGEX, '')
    .replace(/^[,;:\-–—•*]+\s*/, '')
    .replace(/[\s,;:.]+$/, '')
    .trim();
}

/**
 * Splits a string on delimiters (default: comma, semicolon) while preserving
 * delimiters nested inside parentheses () or square brackets [].
 */
export function splitOutsideParentheses(text: string, delimiters: string[] = [',', ';']): string[] {
  const parts: string[] = [];
  let buffer = '';
  let parenDepth = 0;
  let bracketDepth = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);

    if (parenDepth === 0 && bracketDepth === 0 && delimiters.includes(ch)) {
      const cleaned = cleanTopicText(buffer);
      if (cleaned) parts.push(cleaned);
      buffer = '';
    } else {
      buffer += ch;
    }
  }

  const tail = cleanTopicText(buffer);
  if (tail) parts.push(tail);
  return parts;
}

/**
 * Splits a descriptive syllabus paragraph into candidate subtopics without inventing content.
 * Flags uncertain boundaries for manual review while preserving the original description verbatim.
 */
export function extractSubtopicsFromDescription(
  description: string,
  sourcePage?: number,
): { subtopics: ParsedSubtopic[]; reviewRequired: boolean; reviewReason?: string } {
  const cleaned = normalizeWhitespace(description);
  if (!cleaned) {
    return { subtopics: [], reviewRequired: false };
  }

  // Split by sentence boundaries first (avoid splitting abbreviations like e.g., i.e., etc., vs.)
  const protectedText = cleaned
    .replace(/\b(e\.g|i\.e|etc|vs|fig|dr|prof|mr|mrs)\./gi, '$1__DOT__')
    .replace(/\b([A-Z])\.([A-Z])\./g, '$1__DOT__$2__DOT__');

  const sentences = protectedText
    .split(/(?<=[.!?])\s+(?=[A-Z(])/)
    .map((s) => s.replace(/__DOT__/g, '.').trim())
    .filter(Boolean);

  const candidates: string[] = [];
  let reviewRequired = false;
  let reviewReason: string | undefined;

  for (const sentence of sentences) {
    const stripped = sentence.replace(/[.]+$/, '').trim();
    if (!stripped) continue;

    // Split on commas and semicolons outside parentheses
    const rawParts = splitOutsideParentheses(stripped, [',', ';']);

    if (rawParts.length >= 2) {
      for (let i = 0; i < rawParts.length; i += 1) {
        const part = rawParts[i];
        // For the final item of a comma list (length >= 3 items or clearly compound),
        // split a trailing " and " conjunction only when both sides look like concise noun phrases
        // and the left side is not a short standard pair like "input and output" / "addition and subtraction".
        if (i === rawParts.length - 1 && rawParts.length >= 2 && /\band\b/i.test(part)) {
          const andMatch = part.match(/^(.+?)\s+\band\b\s+(.+)$/i);
          if (andMatch) {
            const left = cleanTopicText(andMatch[1]);
            const right = cleanTopicText(andMatch[2]);
            const rightWords = right.split(/\s+/).length;
            const leftWords = left.split(/\s+/).length;
            const shouldSplitAnd =
              rawParts.length >= 3 &&
              left.length >= 3 &&
              right.length >= 3 &&
              leftWords <= 7 &&
              rightWords <= 8 &&
              !/^(?:addition|input|left|front|read|push|lock|create|start|open|design|analysis)$/i.test(
                left.split(/\s+/)[0] ?? '',
              );
            if (shouldSplitAnd) {
              candidates.push(left, right);
              continue;
            }
          }
        }
        candidates.push(part);
      }
    } else if (stripped.length > 0) {
      candidates.push(stripped);
    }
  }

  const seen = new Set<string>();
  const subtopics: ParsedSubtopic[] = [];
  for (const cand of candidates) {
    const title = cleanTopicText(cand)
      .replace(/^and\s+(?:the\s+)?/i, '')
      .replace(/\s+etc$/i, '')
      .trim();
    if (!title || title.length < 2) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    if (title.length > 105) {
      reviewRequired = true;
      reviewReason = 'Long phrase detected — check if subtopics should be split manually.';
    }
    subtopics.push({
      id: makeLocalId('subtopic'),
      title,
      ...(sourcePage ? { sourcePage } : {}),
    });
  }

  // Flag descriptive prose sentences where boundary detection is inherently uncertain
  if (
    subtopics.length === 1 &&
    cleaned.length > 120 &&
    /\b(?:process|role|overview|challenges|concept|between|across|alongside)\b/i.test(cleaned)
  ) {
    reviewRequired = true;
    reviewReason = 'Prose description kept intact — split into subtopics if needed.';
  }

  return { subtopics, reviewRequired, reviewReason };
}

interface ParsedMetadataChunk {
  university?: string;
  degree?: string;
  semester?: string;
  code?: string;
  courseCategory?: string;
  credits?: number;
  ltp?: string;
  totalHours?: number;
  isMetadataLine: boolean;
}

function parseInlineMetadataLine(text: string): ParsedMetadataChunk {
  const norm = normalizeWhitespace(text);
  const result: ParsedMetadataChunk = { isMetadataLine: false };

  // Breadcrumb style: "IGDTUW / B.TECH CSE / SEMESTER IV" or "Univ | B.Tech | Sem 4"
  const parts = norm
    .split(/\s*[/|•·]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  let matchedSignals = 0;

  // Check explicit key-value forms first
  const univKv = norm.match(UNIVERSITY_META_REGEX);
  if (univKv) {
    result.university = univKv[1].trim();
    result.isMetadataLine = true;
    return result;
  }
  const degKv = norm.match(DEGREE_META_REGEX);
  if (degKv) {
    result.degree = degKv[1].trim();
    result.isMetadataLine = true;
    return result;
  }
  const codeKv = norm.match(CODE_META_REGEX);
  if (codeKv) {
    result.code = codeKv[1].trim();
    result.isMetadataLine = true;
    return result;
  }
  const semKv = norm.match(SEMESTER_META_REGEX);
  if (semKv && norm.length <= 36) {
    result.semester = semKv[1].trim();
    result.isMetadataLine = true;
    return result;
  }

  // Analyze slash/pipe-separated metadata tokens
  if (parts.length >= 2) {
    for (const part of parts) {
      if (COURSE_CATEGORY_TOKEN_REGEX.test(part)) {
        result.courseCategory = part.toUpperCase();
        matchedSignals += 1;
        continue;
      }
      const creditsMatch = part.match(CREDITS_META_REGEX);
      if (creditsMatch) {
        result.credits = Number.parseFloat(creditsMatch[1] ?? creditsMatch[2]);
        matchedSignals += 1;
        continue;
      }
      const ltpMatch = part.match(LTP_META_REGEX);
      if (ltpMatch) {
        result.ltp = ltpMatch[1].replace(/\s+/g, '');
        matchedSignals += 1;
        continue;
      }
      const hoursMatch = part.match(TOTAL_HOURS_META_REGEX);
      if (hoursMatch && part.length <= 24) {
        result.totalHours = Number.parseFloat(hoursMatch[1]);
        matchedSignals += 1;
        continue;
      }
      const semMatch = part.match(SEMESTER_INLINE_REGEX);
      if (semMatch && part.length <= 24) {
        result.semester = semMatch[1].toUpperCase();
        matchedSignals += 1;
        continue;
      }
      const degMatch = part.match(DEGREE_INLINE_REGEX);
      if (degMatch && part.length <= 28) {
        result.degree = part.trim();
        matchedSignals += 1;
        continue;
      }
      const codeMatch = part.match(COURSE_CODE_INLINE_REGEX);
      if (codeMatch && part.length <= 16) {
        result.code = normalizeWhitespace(codeMatch[1]);
        matchedSignals += 1;
        continue;
      }
      // Short uppercase institutional acronym in a breadcrumb line (e.g. IGDTUW, DTU, IITD)
      if (/^[A-Z][A-Z0-9.&-]{2,14}$/.test(part) && !result.university) {
        result.university = part;
      }
    }

    if (matchedSignals >= 2 || (matchedSignals >= 1 && (result.semester || result.degree || result.code))) {
      result.isMetadataLine = true;
      return result;
    }
  }

  // Single-line compact metadata containing multiple cues without slash separators
  const hasCredits = CREDITS_META_REGEX.exec(norm);
  const hasLtp = LTP_META_REGEX.exec(norm);
  const hasHours = TOTAL_HOURS_META_REGEX.exec(norm);
  const hasCode = COURSE_CODE_INLINE_REGEX.exec(norm);
  const inlineCount = [hasCredits, hasLtp, hasHours, hasCode].filter(Boolean).length;
  if (inlineCount >= 2 && norm.length <= 96 && !UNIT_HEADING_REGEX.test(norm)) {
    if (hasCode) result.code = normalizeWhitespace(hasCode[1]);
    if (hasCredits) result.credits = Number.parseFloat(hasCredits[1] ?? hasCredits[2]);
    if (hasLtp) result.ltp = hasLtp[1].replace(/\s+/g, '');
    if (hasHours) result.totalHours = Number.parseFloat(hasHours[1]);
    result.isMetadataLine = true;
  }

  return result;
}

function parseUnitHeading(text: string): { number: string; rawNumber: string; title: string; hours?: number } | null {
  const norm = normalizeWhitespace(text);
  const match = norm.match(UNIT_HEADING_REGEX);
  if (!match) return null;

  const rawNumber = match[2].toUpperCase();
  const parsedNum = romanToNumber(rawNumber);
  if (parsedNum === null || parsedNum > 40) return null;

  let rest = (match[3] ?? '').trim();
  let hours: number | undefined;

  const hoursMatch = rest.match(UNIT_HOURS_TRAILING_REGEX);
  if (hoursMatch) {
    hours = Number.parseFloat(hoursMatch[1]);
    rest = rest.slice(0, hoursMatch.index).trim();
  }

  rest = rest.replace(/^[-–—:.\s]+/, '').replace(/[-–—:.\s]+$/, '').trim();
  return {
    number: String(parsedNum),
    rawNumber,
    title: rest,
    ...(hours !== undefined ? { hours } : {}),
  };
}

function stripHeaderFooterSuffix(lineText: string): string {
  return lineText.replace(FOOTER_WITH_PAGE_NUM_REGEX, '').replace(/[/|\-–—\s]+$/, '').trim();
}

function isConfidentRepeatedLine(
  line: StructuredPdfLine,
  totalPages: number,
  bandFrequency: Map<string, number>,
): boolean {
  const norm = normalizeWhitespace(line.text);
  if (!norm) return true;
  if (PAGE_NUMBER_REGEX.test(norm)) return true;
  if (UNIT_HEADING_REGEX.test(norm)) return false;

  if (totalPages < 2) return false;
  if (!line.isTopBand && !line.isBottomBand) return false;

  const threshold = Math.max(2, Math.ceil(totalPages * 0.6));
  if ((bandFrequency.get(norm) ?? 0) >= threshold) return true;

  const withoutPageNum = stripHeaderFooterSuffix(norm);
  if (withoutPageNum.length >= 4 && (bandFrequency.get(withoutPageNum) ?? 0) >= threshold) {
    return true;
  }

  return false;
}

function computeBodyFontSize(lines: StructuredPdfLine[]): number {
  const buckets = new Map<number, number>();
  for (const line of lines) {
    if (line.text.length < 24 || line.isTopBand || line.isBottomBand) continue;
    const rounded = Math.round(line.fontSize * 2) / 2;
    buckets.set(rounded, (buckets.get(rounded) ?? 0) + line.text.length);
  }
  if (buckets.size === 0) return 11;
  let bestSize = 11;
  let bestWeight = -1;
  for (const [size, weight] of buckets.entries()) {
    if (weight > bestWeight) {
      bestWeight = weight;
      bestSize = size;
    }
  }
  return bestSize;
}

function finalizeTopic(
  title: string,
  descriptionLines: string[],
  sourcePage: number | undefined,
  reviewRequired = false,
  reviewReason?: string,
): ParsedTopic {
  const joinedDescription = normalizeWhitespace(
    descriptionLines
      .join(' ')
      .replace(/(\w)-\s+([a-z])/g, '$1$2'), // Only rejoin soft hyphenation before lowercase? Wait: keep technical terms safe!
  );
  // Keep original text faithful — avoid accidentally mangling hyphenated terms like "input-output"
  const faithfulDescription = normalizeWhitespace(descriptionLines.join(' '));
  void joinedDescription;

  const extracted = extractSubtopicsFromDescription(faithfulDescription, sourcePage);
  const needsReview = reviewRequired || extracted.reviewRequired;
  const reason = reviewReason ?? extracted.reviewReason;

  return {
    id: makeLocalId('topic'),
    title: cleanTopicText(title),
    originalDescription: faithfulDescription,
    subtopics: extracted.subtopics,
    ...(sourcePage ? { sourcePage } : {}),
    reviewRequired: needsReview,
    ...(needsReview && reason ? { reviewReason: reason } : {}),
  };
}

/**
 * Primary layout-aware parser for structured PDF pages extracted via PDF.js.
 * Preserves multi-subject boundaries, metadata, unit hours, main topic headings,
 * original descriptions, subtopics, and source pages without hardcoding any syllabus.
 */
function parseStructuredPdfDocument(
  structuredPages: StructuredPdfPage[],
): SyllabusDocument {
  const totalPages = structuredPages.length;
  const warnings: string[] = [];
  const removedHeadersSet = new Set<string>();

  // 1. Collect repeated top/bottom band lines (headers, footers, page numbers)
  const bandFrequency = new Map<string, number>();
  for (const page of structuredPages) {
    const seenOnPage = new Set<string>();
    for (const line of page.lines) {
      if (!line.isTopBand && !line.isBottomBand) continue;
      const norm = normalizeWhitespace(line.text);
      if (norm.length >= 4 && !UNIT_HEADING_REGEX.test(norm)) {
        seenOnPage.add(norm);
      }
      const withoutNum = stripHeaderFooterSuffix(norm);
      if (withoutNum.length >= 4 && !UNIT_HEADING_REGEX.test(withoutNum)) {
        seenOnPage.add(withoutNum);
      }
    }
    for (const text of seenOnPage) {
      bandFrequency.set(text, (bandFrequency.get(text) ?? 0) + 1);
    }
  }

  // Extract document-level metadata from repeated header bands before stripping them
  let docUniversity: string | undefined;
  let docDegree: string | undefined;
  let docSemester: string | undefined;

  const contentLines: StructuredPdfLine[] = [];
  for (const page of structuredPages) {
    for (const line of page.lines) {
      const meta = parseInlineMetadataLine(line.text);
      if (line.isTopBand && meta.isMetadataLine) {
        if (meta.university && !docUniversity) docUniversity = meta.university;
        if (meta.degree && !docDegree) docDegree = meta.degree;
        if (meta.semester && !docSemester) docSemester = meta.semester;
      }

      if (isConfidentRepeatedLine(line, totalPages, bandFrequency)) {
        const cleanLabel = stripHeaderFooterSuffix(normalizeWhitespace(line.text));
        if (cleanLabel && !PAGE_NUMBER_REGEX.test(line.text)) {
          removedHeadersSet.add(cleanLabel);
        }
        continue;
      }

      // Skip standalone running metadata header breadcrumbs in top band even on single-page PDFs
      if (line.isTopBand && meta.isMetadataLine) {
        if (meta.university && !docUniversity) docUniversity = meta.university;
        if (meta.degree && !docDegree) docDegree = meta.degree;
        if (meta.semester && !docSemester) docSemester = meta.semester;
        removedHeadersSet.add(normalizeWhitespace(line.text));
        continue;
      }

      contentLines.push(line);
    }
  }

  // 2. Measure document AND per-page typography baselines (university PDFs often shrink font
  // size on denser subject pages, so footnote/heading thresholds must be page-relative).
  const bodyFontSize = computeBodyFontSize(contentLines);
  const pageBodyFontSize = new Map<number, number>();
  for (const page of structuredPages) {
    const pageLines = contentLines.filter((l) => l.pageNumber === page.pageNumber);
    pageBodyFontSize.set(page.pageNumber, computeBodyFontSize(pageLines) || bodyFontSize);
  }
  const getLocalBodySize = (pageNumber: number) => pageBodyFontSize.get(pageNumber) ?? bodyFontSize;
  const subjectFontThreshold = Math.max(bodyFontSize * 1.42, bodyFontSize + 4.5);

  // Detect whether this PDF actually uses bold contrast inside content lines
  const boldLineCount = contentLines.filter(
    (l) => l.bold && l.fontSize < subjectFontThreshold && !UNIT_HEADING_REGEX.test(l.text),
  ).length;
  const regularLineCount = contentLines.filter((l) => !l.bold && l.text.length >= 25).length;
  const hasBoldHierarchy = boldLineCount >= 2 && regularLineCount >= 2;

  // 3. Identify pages that are pure Course Index / Table of Contents pages
  const indexPages = new Set<number>();
  for (const page of structuredPages) {
    const pageContent = contentLines.filter((l) => l.pageNumber === page.pageNumber);
    const hasUnitOnPage = pageContent.some((l) => UNIT_HEADING_REGEX.test(l.text));
    const hasIndexLabel = pageContent.some((l) => INDEX_HEADING_REGEX.test(l.text));
    if (!hasUnitOnPage && hasIndexLabel) {
      indexPages.add(page.pageNumber);
    }
  }

  // 4. Stream through lines in reading order and build Subject -> Unit -> Topic hierarchy
  interface WorkingTopic {
    title: string;
    sourcePage: number;
    descriptionLines: string[];
  }
  interface WorkingUnit {
    number: string;
    title: string;
    hours?: number;
    sourcePage: number;
    topics: WorkingTopic[];
    looseLines: string[];
  }
  interface WorkingSubject {
    name: string;
    code: string;
    university?: string;
    degree?: string;
    semester?: string;
    courseCategory?: string;
    credits?: number;
    ltp?: string;
    totalHours?: number;
    descriptionLines: string[];
    sourcePages: Set<number>;
    units: WorkingUnit[];
    lastHeadingSize: number;
    lastHeadingY: number | null;
    lastHeadingPage: number | null;
  }

  const workingSubjects: WorkingSubject[] = [];
  const state: {
    subject: WorkingSubject | null;
    unit: WorkingUnit | null;
    topic: WorkingTopic | null;
  } = {
    subject: null,
    unit: null,
    topic: null,
  };

  const ensureSubject = (pageNumber: number): WorkingSubject => {
    if (!state.subject) {
      state.subject = {
        name: '',
        code: '',
        university: docUniversity,
        degree: docDegree,
        semester: docSemester,
        descriptionLines: [],
        sourcePages: new Set([pageNumber]),
        units: [],
        lastHeadingSize: 0,
        lastHeadingY: null,
        lastHeadingPage: null,
      };
      workingSubjects.push(state.subject);
    }
    return state.subject;
  };

  const flushTopic = () => {
    if (state.unit && state.topic) {
      state.unit.topics.push(state.topic);
      state.topic = null;
    }
  };

  const flushUnit = () => {
    flushTopic();
    if (state.subject && state.unit) {
      state.subject.units.push(state.unit);
      state.unit = null;
    }
  };

  const startNewSubject = (name: string, line: StructuredPdfLine) => {
    flushUnit();
    const subj: WorkingSubject = {
      name: normalizeWhitespace(name),
      code: '',
      university: docUniversity,
      degree: docDegree,
      semester: docSemester,
      descriptionLines: [],
      sourcePages: new Set([line.pageNumber]),
      units: [],
      lastHeadingSize: line.fontSize,
      lastHeadingY: line.y,
      lastHeadingPage: line.pageNumber,
    };
    workingSubjects.push(subj);
    state.subject = subj;
  };

  for (const line of contentLines) {
    if (indexPages.has(line.pageNumber)) continue;

    const text = normalizeWhitespace(line.text);
    if (!text) continue;

    // A. Prominent Subject Title Heading (font size significantly larger than body)
    const isLargeHeading =
      line.fontSize >= subjectFontThreshold &&
      !UNIT_HEADING_REGEX.test(text) &&
      !INDEX_HEADING_REGEX.test(text) &&
      !PAGE_NUMBER_REGEX.test(text) &&
      text.length >= 3 &&
      text.length <= 140 &&
      !/[.!?]$/.test(text);

    if (isLargeHeading) {
      // Join multi-line subject titles (consecutive lines with matching large font size)
      if (
        state.subject &&
        state.subject.units.length === 0 &&
        state.subject.lastHeadingPage === line.pageNumber &&
        state.subject.lastHeadingY !== null &&
        Math.abs(state.subject.lastHeadingY - line.y) <= line.fontSize * 1.6 &&
        Math.abs(state.subject.lastHeadingSize - line.fontSize) <= 2
      ) {
        state.subject.name = `${state.subject.name} ${text}`.trim();
        state.subject.lastHeadingY = line.y;
        continue;
      }

      const metaCheck = parseInlineMetadataLine(text);
      if (!metaCheck.isMetadataLine) {
        startNewSubject(text, line);
        continue;
      }
    }

    // B. Explicit "Subject: ..." labeled line
    const subjKv = text.match(SUBJECT_META_REGEX);
    if (subjKv) {
      startNewSubject(subjKv[1].replace(/\.$/, ''), line);
      continue;
    }

    // C. Check Unit heading (e.g. "UNIT I   Digital logic and data representation   12 hours")
    const unitInfo = parseUnitHeading(text);
    if (unitInfo) {
      const subj = ensureSubject(line.pageNumber);
      // If unit number resets back to 1 after an existing unit >= 2 and no new subject heading appeared,
      // treat as a new subject boundary.
      const prevUnits = state.unit ? [...subj.units, state.unit] : subj.units;
      if (unitInfo.number === '1' && prevUnits.some((u) => Number.parseInt(u.number, 10) >= 2)) {
        startNewSubject('', line);
      } else {
        flushUnit();
      }
      state.subject?.sourcePages.add(line.pageNumber);
      state.unit = {
        number: unitInfo.number,
        title: unitInfo.title || `Unit ${unitInfo.rawNumber}`,
        hours: unitInfo.hours,
        sourcePage: line.pageNumber,
        topics: [],
        looseLines: [],
      };
      continue;
    }

    // D. Footnotes / course sheet disclaimers (non-bold text smaller than this page's body font
    // after extra vertical spacing, or explicit footnote prefix). Checked before metadata so
    // prose footnotes mentioning "hours" or "L-T-P" are kept as notes rather than discarded.
    const localBodySize = getLocalBodySize(line.pageNumber);
    const localFootnoteThreshold = localBodySize * 0.92;
    const isSmallFootnote =
      !line.bold &&
      line.fontSize < localFootnoteThreshold &&
      (line.gapBefore >= localBodySize * 1.4 || FOOTNOTE_PREFIX_REGEX.test(text));
    if (isSmallFootnote || (FOOTNOTE_PREFIX_REGEX.test(text) && state.topic !== null)) {
      if (state.subject) {
        state.subject.descriptionLines.push(text);
      }
      continue;
    }

    // E. Metadata line (code, credits, L-T-P, totalHours, category, university/degree/semester)
    const meta = parseInlineMetadataLine(text);
    if (meta.isMetadataLine) {
      if (meta.university && !docUniversity) docUniversity = meta.university;
      if (meta.degree && !docDegree) docDegree = meta.degree;
      if (meta.semester && !docSemester) docSemester = meta.semester;

      if (state.subject && state.unit === null) {
        if (meta.university) state.subject.university = meta.university;
        if (meta.degree) state.subject.degree = meta.degree;
        if (meta.semester) state.subject.semester = meta.semester;
        if (meta.code && !state.subject.code) state.subject.code = meta.code;
        if (meta.courseCategory && !state.subject.courseCategory) {
          state.subject.courseCategory = meta.courseCategory;
        }
        if (meta.credits !== undefined && state.subject.credits === undefined) {
          state.subject.credits = meta.credits;
        }
        if (meta.ltp && !state.subject.ltp) state.subject.ltp = meta.ltp;
        if (meta.totalHours !== undefined && state.subject.totalHours === undefined) {
          state.subject.totalHours = meta.totalHours;
        }
      }
      continue;
    }

    // F. Content inside an active Unit
    if (state.unit) {
      state.subject?.sourcePages.add(line.pageNumber);

      if (hasBoldHierarchy) {
        const isBoldTopicHeading =
          line.bold &&
          text.length >= 2 &&
          text.length <= 140 &&
          !/[.!?]$/.test(text) &&
          !BULLET_PREFIX_REGEX.test(text);

        if (isBoldTopicHeading) {
          // Join multi-line bold topic heading if directly adjacent with very tight vertical spacing
          if (
            state.topic &&
            state.topic.descriptionLines.length === 0 &&
            state.topic.sourcePage === line.pageNumber &&
            line.gapBefore > 0 &&
            line.gapBefore <= line.fontSize * 1.35
          ) {
            state.topic.title = `${state.topic.title} ${text}`.trim();
          } else {
            flushTopic();
            state.topic = {
              title: text,
              sourcePage: line.pageNumber,
              descriptionLines: [],
            };
          }
          continue;
        }

        if (state.topic) {
          state.topic.descriptionLines.push(text);
        } else {
          state.unit.looseLines.push(text);
        }
      } else {
        state.unit.looseLines.push(text);
      }
      continue;
    }

    // G. Non-unit preamble text before first unit
    if (state.subject && state.subject.units.length === 0 && !state.unit) {
      state.subject.descriptionLines.push(text);
    }
  }

  flushUnit();

  // 5. Convert working structures into strongly-typed SyllabusDocument
  const subjects: ParsedSubject[] = [];

  for (const ws of workingSubjects) {
    // Skip cover/index headings that have zero units when real unit-bearing subjects exist
    const hasAnyUnits = workingSubjects.some((other) => other.units.length > 0);
    if (ws.units.length === 0 && hasAnyUnits) {
      if (ws.name) {
        warnings.push(`Skipped cover or index section "${ws.name}" (no syllabus units detected).`);
      }
      continue;
    }

    const units: ParsedUnit[] = ws.units.map((wu) => {
      const topics: ParsedTopic[] = wu.topics.map((wt) =>
        finalizeTopic(wt.title, wt.descriptionLines, wt.sourcePage),
      );

      // Handle plain/non-bold PDFs inside a unit using the generalized text extractor
      if (wu.looseLines.length > 0) {
        const plainTopics = extractTopicsFromPlainLines(wu.looseLines, wu.sourcePage);
        topics.push(...plainTopics);
      }

      const unitReview = topics.length === 0 || topics.some((t) => t.reviewRequired);
      return {
        id: makeLocalId('unit'),
        number: wu.number,
        title: wu.title,
        ...(wu.hours !== undefined ? { hours: wu.hours } : {}),
        sourcePage: wu.sourcePage,
        topics,
        reviewRequired: unitReview,
      };
    });

    const computedHours =
      ws.totalHours ??
      (units.every((u) => typeof u.hours === 'number') && units.length > 0
        ? units.reduce((sum, u) => sum + (u.hours ?? 0), 0)
        : undefined);

    const subjectReview =
      !ws.name || units.length === 0 || units.some((u) => u.reviewRequired);

    subjects.push({
      id: makeLocalId('subject'),
      name: ws.name || (ws.code ? `Subject ${ws.code}` : 'Untitled Subject'),
      code: ws.code,
      university: ws.university ?? docUniversity,
      degree: ws.degree ?? docDegree,
      semester: ws.semester ?? docSemester,
      courseCategory: ws.courseCategory,
      credits: ws.credits,
      ltp: ws.ltp,
      ...(computedHours !== undefined ? { totalHours: computedHours } : {}),
      description: ws.descriptionLines.join(' ').trim() || undefined,
      sourcePages: Array.from(ws.sourcePages).sort((a, b) => a - b),
      units,
      reviewRequired: subjectReview,
      selected: units.length > 0,
    });
  }

  // Fallback if zero subjects detected
  if (subjects.length === 0) {
    const rawLines = contentLines.map((l) => l.text);
    const topics = extractTopicsFromPlainLines(rawLines, contentLines[0]?.pageNumber ?? 1);
    warnings.push(
      'No UNIT / Chapter / Module headings were detected. Content was placed in a single unit for manual organization.',
    );
    subjects.push({
      id: makeLocalId('subject'),
      name: 'Untitled Subject',
      code: '',
      university: docUniversity,
      degree: docDegree,
      semester: docSemester,
      sourcePages: structuredPages.map((p) => p.pageNumber),
      units: [
        {
          id: makeLocalId('unit'),
          number: '1',
          title: 'Unorganized Content',
          sourcePage: 1,
          topics,
          reviewRequired: true,
        },
      ],
      reviewRequired: true,
      selected: true,
    });
  }

  if (indexPages.size > 0) {
    warnings.push(
      `Skipped ${indexPages.size} course index page${indexPages.size === 1 ? '' : 's'} while extracting detailed syllabi.`,
    );
  }

  const removedHeaders = Array.from(removedHeadersSet);
  if (removedHeaders.length > 0) {
    warnings.push(
      `Removed ${removedHeaders.length} repeated header/footer line${removedHeaders.length === 1 ? '' : 's'}.`,
    );
  }

  return {
    university: docUniversity,
    degree: docDegree,
    semester: docSemester,
    subjects,
    warnings,
    removedHeaders,
    pageCount: totalPages,
    provider: 'rule-based',
  };
}

/**
 * Extracts hierarchical topics from plain text lines (pasted syllabus or PDFs without bold styling).
 * Supports:
 * - Bullet/numbered lists
 * - Colon-prefixed main topic + subtopics ("Normalization: 1NF, 2NF, 3NF")
 * - Classic comma/semicolon topic lists ("Propositions, Truth Tables, ...")
 */
function extractTopicsFromPlainLines(lines: string[], sourcePage?: number): ParsedTopic[] {
  const topics: ParsedTopic[] = [];
  const hasBullets = lines.some((line) => BULLET_PREFIX_REGEX.test(line));

  const pushColonOrList = (text: string) => {
    const cleaned = cleanTopicText(text);
    if (!cleaned) return;

    const colonIdx = cleaned.indexOf(':');
    if (colonIdx > 1 && colonIdx < cleaned.length - 1) {
      const head = cleanTopicText(cleaned.slice(0, colonIdx));
      const tail = cleaned.slice(colonIdx + 1).trim();
      const extracted = extractSubtopicsFromDescription(tail, sourcePage);
      if (head && extracted.subtopics.length >= 2) {
        topics.push({
          id: makeLocalId('topic'),
          title: head,
          originalDescription: tail,
          subtopics: extracted.subtopics,
          ...(sourcePage ? { sourcePage } : {}),
          reviewRequired: head.length > 140 || extracted.reviewRequired,
          ...(extracted.reviewReason ? { reviewReason: extracted.reviewReason } : {}),
        });
        return;
      }
    }

    const parts = splitOutsideParentheses(cleaned, [',', ';']);
    for (const part of parts) {
      topics.push({
        id: makeLocalId('topic'),
        title: part,
        originalDescription: '',
        subtopics: [],
        ...(sourcePage ? { sourcePage } : {}),
        reviewRequired: part.length > 140,
      });
    }
  };

  if (hasBullets) {
    let buffer = '';
    const flush = () => {
      const norm = normalizeWhitespace(buffer);
      if (!norm) return;
      pushColonOrList(norm);
      buffer = '';
    };
    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        flush();
        continue;
      }
      if (BULLET_PREFIX_REGEX.test(trimmed)) {
        flush();
        buffer = trimmed.replace(BULLET_PREFIX_REGEX, '');
      } else {
        buffer = buffer ? `${buffer} ${trimmed}` : trimmed;
      }
    }
    flush();
    return topics;
  }

  // Group contiguous non-empty lines into blocks
  const blocks: string[][] = [];
  let curBlock: string[] = [];
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (curBlock.length > 0) {
        blocks.push(curBlock);
        curBlock = [];
      }
    } else {
      curBlock.push(trimmed);
    }
  }
  if (curBlock.length > 0) blocks.push(curBlock);

  for (const blockLines of blocks) {
    // Detect heading line + description block: short first line (no comma/semicolon/period)
    // followed by a longer descriptive line containing commas or sentences.
    if (
      blockLines.length >= 2 &&
      blockLines[0].length <= 68 &&
      !/[,;:.!?]$/.test(blockLines[0]) &&
      !blockLines[0].includes(',') &&
      !blockLines[0].includes(';') &&
      (blockLines.slice(1).join(' ').includes('.') || blockLines.slice(1).join(' ').length > 90)
    ) {
      const heading = blockLines[0];
      const desc = blockLines.slice(1).join(' ');
      topics.push(finalizeTopic(heading, [desc], sourcePage));
      continue;
    }

    const joined = blockLines.join(' ');
    const majorParts = joined.includes(';') ? splitOutsideParentheses(joined, [';']) : [joined];
    for (const part of majorParts) {
      pushColonOrList(part);
    }
  }

  return topics;
}

/**
 * Removes lines that repeat across most pages (typical running headers/footers in plain text PDFs)
 * as well as standalone page-number lines.
 */
function stripRepeatedHeadersFooters(pages: string[]): {
  cleanedText: string;
  removedHeaders: string[];
} {
  if (pages.length < 2) {
    const single = pages.join('\n').split(/\r?\n/);
    const filtered = single.filter((line) => !PAGE_NUMBER_REGEX.test(line));
    return { cleanedText: filtered.join('\n'), removedHeaders: [] };
  }

  const lineFrequency = new Map<string, number>();
  for (const page of pages) {
    const uniqueLines = new Set(
      page
        .split(/\r?\n/)
        .map(normalizeWhitespace)
        .filter((line) => line.length >= 4 && !UNIT_HEADING_REGEX.test(line)),
    );
    for (const line of uniqueLines) {
      lineFrequency.set(line, (lineFrequency.get(line) ?? 0) + 1);
    }
  }

  const threshold = Math.max(2, Math.ceil(pages.length * 0.6));
  const repeated = new Set<string>();
  for (const [line, count] of lineFrequency.entries()) {
    if (count >= threshold) repeated.add(line);
  }

  const outLines: string[] = [];
  for (const page of pages) {
    for (const rawLine of page.split(/\r?\n/)) {
      const norm = normalizeWhitespace(rawLine);
      if (!norm) {
        outLines.push('');
        continue;
      }
      if (PAGE_NUMBER_REGEX.test(norm) || repeated.has(norm)) continue;
      outLines.push(rawLine);
    }
    outLines.push('');
  }

  return {
    cleanedText: outLines.join('\n'),
    removedHeaders: Array.from(repeated),
  };
}

/**
 * Converts a plain-text / pasted syllabus into the multi-subject SyllabusDocument model.
 */
function parsePlainTextDocument(rawText: string, pages?: string[]): SyllabusDocument {
  const warnings: string[] = [];
  let text = rawText;
  let removedHeaders: string[] = [];

  if (pages && pages.length > 0) {
    const cleaned = stripRepeatedHeadersFooters(pages);
    text = cleaned.cleanedText;
    removedHeaders = cleaned.removedHeaders;
  } else {
    text = text
      .split(/\r?\n/)
      .filter((line) => !PAGE_NUMBER_REGEX.test(line))
      .join('\n');
  }

  const lines = text.split(/\r?\n/);
  const nonEmptyLines = lines.map((l) => l.trim()).filter(Boolean);

  if (nonEmptyLines.length === 0) {
    return {
      subjects: [],
      warnings: ['No syllabus text found. Paste text, upload a digital PDF, or add units manually.'],
      removedHeaders,
      pageCount: pages?.length ?? 1,
      provider: 'rule-based',
    };
  }

  let docUniversity: string | undefined;
  let docDegree: string | undefined;
  let docSemester: string | undefined;

  interface PlainUnitBucket {
    number: string;
    rawNumber: string;
    title: string;
    hours?: number;
    needsTitleFromNextLine: boolean;
    contentLines: string[];
  }
  interface PlainSubjectBucket {
    name: string;
    code: string;
    semester?: string;
    courseCategory?: string;
    credits?: number;
    ltp?: string;
    totalHours?: number;
    units: PlainUnitBucket[];
    preambleLines: string[];
  }

  const subjectsOut: PlainSubjectBucket[] = [];
  let curSubject: PlainSubjectBucket = {
    name: '',
    code: '',
    units: [],
    preambleLines: [],
  };
  subjectsOut.push(curSubject);

  for (const rawLine of lines) {
    const line = normalizeWhitespace(rawLine);

    if (!line) {
      if (curSubject.units.length > 0) {
        curSubject.units[curSubject.units.length - 1].contentLines.push('');
      }
      continue;
    }

    const subjMatch = line.match(SUBJECT_META_REGEX);
    if (subjMatch) {
      const nextName = subjMatch[1].replace(/\.$/, '').trim();
      if (curSubject.name || curSubject.units.length > 0) {
        curSubject = { name: nextName, code: '', units: [], preambleLines: [] };
        subjectsOut.push(curSubject);
      } else {
        curSubject.name = nextName;
      }
      continue;
    }

    const unitInfo = parseUnitHeading(line);
    if (unitInfo) {
      // Restart subject automatically if unit numbering resets back to 1 after unit >= 2
      if (
        unitInfo.number === '1' &&
        curSubject.units.some((u) => Number.parseInt(u.number, 10) >= 2)
      ) {
        curSubject = { name: '', code: '', units: [], preambleLines: [] };
        subjectsOut.push(curSubject);
      }
      curSubject.units.push({
        number: unitInfo.number,
        rawNumber: unitInfo.rawNumber,
        title: unitInfo.title,
        hours: unitInfo.hours,
        needsTitleFromNextLine: unitInfo.title.length === 0,
        contentLines: [],
      });
      continue;
    }

    const meta = parseInlineMetadataLine(line);
    if (meta.isMetadataLine) {
      if (meta.university && !docUniversity) docUniversity = meta.university;
      if (meta.degree && !docDegree) docDegree = meta.degree;
      if (meta.semester && !docSemester) docSemester = meta.semester;
      if (curSubject.units.length === 0) {
        if (meta.code && !curSubject.code) curSubject.code = meta.code;
        if (meta.semester && !curSubject.semester) curSubject.semester = meta.semester;
        if (meta.courseCategory && !curSubject.courseCategory) {
          curSubject.courseCategory = meta.courseCategory;
        }
        if (meta.credits !== undefined && curSubject.credits === undefined) {
          curSubject.credits = meta.credits;
        }
        if (meta.ltp && !curSubject.ltp) curSubject.ltp = meta.ltp;
        if (meta.totalHours !== undefined && curSubject.totalHours === undefined) {
          curSubject.totalHours = meta.totalHours;
        }
      }
      continue;
    }

    if (curSubject.units.length === 0) {
      curSubject.preambleLines.push(rawLine);
      continue;
    }

    const curUnit = curSubject.units[curSubject.units.length - 1];
    if (curUnit.needsTitleFromNextLine) {
      if (line.length <= 90 && !line.includes(',') && !line.includes(';') && !BULLET_PREFIX_REGEX.test(line)) {
        const trailingHours = line.match(UNIT_HOURS_TRAILING_REGEX);
        if (trailingHours) {
          curUnit.hours = Number.parseFloat(trailingHours[1]);
          curUnit.title = line.slice(0, trailingHours.index).replace(/[:.]+$/, '').trim();
        } else {
          curUnit.title = line.replace(HOURS_SUFFIX_REGEX, '').replace(/[:.]+$/, '').trim();
        }
        curUnit.needsTitleFromNextLine = false;
        continue;
      }
      curUnit.needsTitleFromNextLine = false;
    }
    curUnit.contentLines.push(rawLine);
  }

  const finalSubjects: ParsedSubject[] = subjectsOut
    .filter((s) => s.name || s.units.length > 0 || s.preambleLines.some((l) => l.trim()))
    .map((s) => {
      if (s.units.length === 0) {
        const topics = extractTopicsFromPlainLines(s.preambleLines, 1);
        warnings.push(
          'No UNIT / Chapter / Module headings were detected. Content was placed in a single unit so you can organize it manually.',
        );
        return {
          id: makeLocalId('subject'),
          name: s.name || 'Untitled Subject',
          code: s.code,
          university: docUniversity,
          degree: docDegree,
          semester: s.semester ?? docSemester,
          courseCategory: s.courseCategory,
          credits: s.credits,
          ltp: s.ltp,
          totalHours: s.totalHours,
          sourcePages: [1],
          units: [
            {
              id: makeLocalId('unit'),
              number: '1',
              title: 'Unorganized Content',
              sourcePage: 1,
              topics,
              reviewRequired: true,
            },
          ],
          reviewRequired: true,
          selected: true,
        };
      }

      const units: ParsedUnit[] = s.units.map((u) => {
        const topics = extractTopicsFromPlainLines(u.contentLines, 1);
        const unitTitle = u.title || `Unit ${u.rawNumber}`;
        const reviewRequired = !u.title || topics.length === 0 || topics.some((t) => t.reviewRequired);
        if (topics.length === 0) {
          warnings.push(`Unit ${u.number} (${unitTitle}) has no topics detected — review and add manually.`);
        }
        return {
          id: makeLocalId('unit'),
          number: u.number,
          title: unitTitle,
          ...(u.hours !== undefined ? { hours: u.hours } : {}),
          sourcePage: 1,
          topics,
          reviewRequired,
        };
      });

      return {
        id: makeLocalId('subject'),
        name: s.name || (s.code ? `Subject ${s.code}` : 'Untitled Subject'),
        code: s.code,
        university: docUniversity,
        degree: docDegree,
        semester: s.semester ?? docSemester,
        courseCategory: s.courseCategory,
        credits: s.credits,
        ltp: s.ltp,
        totalHours: s.totalHours,
        sourcePages: [1],
        units,
        reviewRequired: !s.name || units.some((u) => u.reviewRequired),
        selected: true,
      };
    });

  if (removedHeaders.length > 0) {
    warnings.push(
      `Removed ${removedHeaders.length} repeated page header/footer line${removedHeaders.length === 1 ? '' : 's'}.`,
    );
  }

  return {
    university: docUniversity,
    degree: docDegree,
    semester: docSemester,
    subjects: finalSubjects,
    warnings,
    removedHeaders,
    pageCount: pages?.length ?? 1,
    provider: 'rule-based',
  };
}

/**
 * Default local, offline, rule-based syllabus parser provider.
 */
export const ruleBasedSyllabusProvider: SyllabusParserProvider = {
  id: 'rule-based',
  name: 'Local Rule-Based Parser',
  requiresNetwork: false,
  parse(input: SyllabusParseInput): SyllabusDocument {
    if (input.structuredPages && input.structuredPages.length > 0) {
      return parseStructuredPdfDocument(input.structuredPages);
    }
    return parsePlainTextDocument(input.rawText, input.pages);
  },
};

/**
 * Parses syllabus input into a hierarchical multi-subject SyllabusDocument.
 * Accepts an optional SyllabusParserProvider so future AI providers can plug in cleanly.
 */
export async function parseStructuredSyllabus(
  input: SyllabusParseInput,
  provider: SyllabusParserProvider = ruleBasedSyllabusProvider,
): Promise<SyllabusDocument> {
  return provider.parse(input);
}

/**
 * Computes completion progress safely (handles zero-topic subjects without NaN).
 */
export function computeSubjectProgress(units: SyllabusUnit[]): {
  totalTopics: number;
  completedTopics: number;
  progressPercent: number;
} {
  const totalTopics = units.reduce((sum, u) => sum + u.topics.length, 0);
  const completedTopics = units.reduce(
    (sum, u) => sum + u.topics.filter((t) => t.status === 'completed').length,
    0,
  );
  const progressPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  return { totalTopics, completedTopics, progressPercent };
}

/**
 * Converts a ParsedSubject from the hierarchical extractor into the API CreateSubjectPayload.
 */
export function parsedSubjectToCreatePayload(subject: ParsedSubject, color: string) {
  return {
    name: subject.name.trim(),
    code: subject.code.trim(),
    semester: (subject.semester ?? '').trim(),
    university: (subject.university ?? '').trim(),
    degree: (subject.degree ?? '').trim(),
    courseCategory: (subject.courseCategory ?? '').trim(),
    ltp: (subject.ltp ?? '').trim(),
    ...(typeof subject.credits === 'number' ? { credits: subject.credits } : {}),
    ...(typeof subject.totalHours === 'number' ? { totalHours: subject.totalHours } : {}),
    color,
    description: (subject.description ?? '').trim(),
    units: subject.units.map((u, uIdx) => ({
      id: u.id,
      number: u.number.trim() || String(uIdx + 1),
      title: u.title.trim() || `Unit ${uIdx + 1}`,
      ...(typeof u.hours === 'number' ? { hours: u.hours } : {}),
      ...(u.sourcePage ? { sourcePage: u.sourcePage } : {}),
      order: uIdx,
      flaggedForReview: u.reviewRequired,
      reviewRequired: u.reviewRequired,
      topics: u.topics
        .map((t) => ({ ...t, title: t.title.trim() }))
        .filter((t) => t.title.length > 0)
        .map((t, tIdx) => ({
          id: t.id,
          title: t.title,
          originalDescription: t.originalDescription,
          status: 'not_started' as const,
          subtopics: t.subtopics.map((s) => s.title.trim()).filter(Boolean),
          subtopicItems: t.subtopics
            .map((s) => ({ ...s, title: s.title.trim() }))
            .filter((s) => s.title.length > 0),
          ...(t.sourcePage ? { sourcePage: t.sourcePage } : {}),
          order: tIdx,
          flaggedForReview: t.reviewRequired,
          reviewRequired: t.reviewRequired,
        })),
    })),
  };
}

/**
 * Backward-compatible single-subject parser retained for legacy callers & existing unit tests.
 */
export interface ParseSyllabusOptions {
  pages?: string[];
}

export function parseSyllabusText(
  rawText: string,
  options: ParseSyllabusOptions = {},
): ParsedSyllabusResult {
  const doc = parsePlainTextDocument(rawText, options.pages);
  if (doc.subjects.length === 0) {
    return {
      subjectName: '',
      subjectCode: '',
      semester: '',
      units: [],
      warnings: doc.warnings,
      removedHeaders: doc.removedHeaders,
      rawLineCount: 0,
      hasDetectedHeadings: false,
    };
  }

  const first = doc.subjects[0];
  const hasDetectedHeadings = first.units.some((u) => u.title !== 'Unorganized Content');

  // Preserve original Roman numeral label if present in text for backward compatibility
  const rawUnitMatches = Array.from(
    rawText.matchAll(/^\s*(?:UNIT|CHAPTER|MODULE)\s*(?:[-:\s]+)\s*([IVXLCDM]+|\d+)\b/gim),
  ).map((m) => m[1].toUpperCase());

  const units: SyllabusUnit[] = first.units.map((u, idx) => ({
    id: u.id,
    number: hasDetectedHeadings && rawUnitMatches[idx] ? rawUnitMatches[idx] : u.number,
    title: u.title,
    ...(u.hours !== undefined ? { hours: u.hours } : {}),
    ...(u.sourcePage ? { sourcePage: u.sourcePage } : {}),
    order: idx,
    flaggedForReview: u.reviewRequired,
    reviewRequired: u.reviewRequired,
    topics: u.topics.map((t, tIdx): SyllabusTopic => ({
      id: t.id,
      title: t.title,
      originalDescription: t.originalDescription,
      status: 'not_started',
      subtopics: t.subtopics.map((s) => s.title),
      subtopicItems: t.subtopics,
      ...(t.sourcePage ? { sourcePage: t.sourcePage } : {}),
      order: tIdx,
      flaggedForReview: t.reviewRequired,
      reviewRequired: t.reviewRequired,
    })),
  }));

  return {
    subjectName: first.name === 'Untitled Subject' ? '' : first.name,
    subjectCode: first.code,
    semester: first.semester ?? '',
    units,
    warnings: doc.warnings,
    removedHeaders: doc.removedHeaders,
    rawLineCount: rawText.split(/\r?\n/).filter((l) => l.trim()).length,
    hasDetectedHeadings,
  };
}

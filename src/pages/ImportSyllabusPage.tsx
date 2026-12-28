import { useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Loader2,
  PenLine,
  Upload,
} from 'lucide-react';
import { ImportConflictModal } from '@/components/subjects/ImportConflictModal';
import { PdfPagePreview } from '@/components/subjects/PdfPagePreview';
import { SyllabusPreview } from '@/components/subjects/SyllabusPreview';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useSubjects } from '@/hooks/useSubjects';
import { useToast } from '@/hooks/useToast';
import {
  SUBJECT_COLORS,
  type BulkImportItemResult,
  type BulkImportSubjectItem,
  type ImportConflictResolution,
} from '@/types/subject';
import type { ParsedSubject, StructuredPdfPage, SyllabusDocument } from '@/types/syllabus';
import { cn } from '@/utils/cn';
import { extractTextFromPdf, validatePdfFile } from '@/utils/pdfExtractor';
import {
  parsedSubjectToCreatePayload,
  parseStructuredSyllabus,
} from '@/utils/syllabusParser';

type ImportMethod = 'pdf' | 'paste' | 'manual';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function ImportSyllabusPage() {
  const { bulkImportSubjects } = useSubjects();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [method, setMethod] = useState<ImportMethod>('pdf');
  const [dragActive, setDragActive] = useState(false);

  // Source input state
  const [rawText, setRawText] = useState('');
  const [extractedPages, setExtractedPages] = useState<string[] | undefined>(undefined);
  const [structuredPages, setStructuredPages] = useState<StructuredPdfPage[] | undefined>(undefined);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [previewPage, setPreviewPage] = useState(1);
  const [showPdfPanel, setShowPdfPanel] = useState(true);
  const [mobileTab, setMobileTab] = useState<'extracted' | 'pdf'>('extracted');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);
  const [ocrWarning, setOcrWarning] = useState<string | null>(null);

  // Hierarchical preview state (Step 2)
  const [docMeta, setDocMeta] = useState<Pick<SyllabusDocument, 'university' | 'degree' | 'semester' | 'warnings'>>({
    warnings: [],
  });
  const [subjects, setSubjects] = useState<ParsedSubject[]>([]);
  const [subjectColors, setSubjectColors] = useState<Record<string, string>>({});

  // Import & conflict resolution state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [partialSummary, setPartialSummary] = useState<BulkImportItemResult[] | null>(null);
  const [conflicts, setConflicts] = useState<BulkImportItemResult[]>([]);
  const [conflictModalOpen, setConflictModalOpen] = useState(false);

  const applyDocument = (doc: SyllabusDocument) => {
    if (doc.subjects.length === 0) {
      setInputError(doc.warnings[0] ?? 'Please enter syllabus text to analyze.');
      return;
    }
    const colors: Record<string, string> = {};
    doc.subjects.forEach((s, idx) => {
      colors[s.id] = SUBJECT_COLORS[idx % SUBJECT_COLORS.length].value;
    });
    setDocMeta({
      university: doc.university,
      degree: doc.degree,
      semester: doc.semester,
      warnings: doc.warnings,
    });
    setSubjects(doc.subjects);
    setSubjectColors(colors);
    setPreviewPage(doc.subjects[0]?.sourcePages[0] ?? 1);
    setMobileTab('extracted');
    setSaveError(null);
    setPartialSummary(null);
    setConflicts([]);
    setConflictModalOpen(false);
    setStep(2);
  };

  const handleAnalyzeClick = async () => {
    setInputError(null);
    setOcrWarning(null);

    if (method === 'manual') {
      const subjId = makeId('subject');
      const unitId = makeId('unit');
      applyDocument({
        subjects: [
          {
            id: subjId,
            name: 'New Subject',
            code: '',
            sourcePages: [],
            units: [
              {
                id: unitId,
                number: '1',
                title: 'Introduction',
                topics: [],
                reviewRequired: false,
              },
            ],
            reviewRequired: false,
            selected: true,
          },
        ],
        warnings: [],
        removedHeaders: [],
        pageCount: 1,
        provider: 'manual',
      });
      return;
    }

    if (!rawText.trim() && (!structuredPages || structuredPages.length === 0)) {
      setInputError('Paste your syllabus text or upload a digital PDF before analyzing.');
      return;
    }

    const doc = await parseStructuredSyllabus({
      rawText,
      pages: extractedPages,
      structuredPages,
    });
    applyDocument(doc);
  };

  const handleFile = async (file: File) => {
    setInputError(null);
    setOcrWarning(null);
    const validationError = validatePdfFile(file);
    if (validationError) {
      setInputError(validationError);
      return;
    }

    setExtracting(true);
    setSelectedFileName(file.name);
    try {
      const bytes = await file.arrayBuffer();
      const result = await extractTextFromPdf(file);
      if (result.isLikelyScanned) {
        setRawText('');
        setExtractedPages(undefined);
        setStructuredPages(undefined);
        setPdfBytes(null);
        setPdfPageCount(0);
        setOcrWarning(
          `Extracted almost no text from "${file.name}" (${result.pageCount} page${result.pageCount === 1 ? '' : 's'}). This PDF appears to contain scanned images and requires OCR before StudySprint can parse it. Paste the syllabus text manually instead.`,
        );
        return;
      }

      setPdfBytes(bytes);
      setPdfPageCount(result.pageCount);
      setRawText(result.text);
      setExtractedPages(result.pages);
      setStructuredPages(result.structuredPages);

      const doc = await parseStructuredSyllabus({
        rawText: result.text,
        pages: result.pages,
        structuredPages: result.structuredPages,
      });
      applyDocument(doc);
    } catch (err) {
      setInputError(
        err instanceof Error
          ? `Could not read PDF: ${err.message}`
          : 'Could not extract text from this PDF file.',
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const buildPayloadItems = (
    targetSubjects: ParsedSubject[],
    resolutions?: Record<string, { resolution: ImportConflictResolution; replaceSubjectId?: string }>,
  ): BulkImportSubjectItem[] => {
    return targetSubjects.map((subject, idx) => {
      const color = subjectColors[subject.id] ?? SUBJECT_COLORS[idx % SUBJECT_COLORS.length].value;
      const base = parsedSubjectToCreatePayload(subject, color);
      const res = resolutions?.[subject.id];
      return {
        ...base,
        clientId: subject.id,
        ...(res ? { resolution: res.resolution, replaceSubjectId: res.replaceSubjectId } : {}),
      };
    });
  };

  const executeImport = async (
    targetSubjects: ParsedSubject[],
    resolutions?: Record<string, { resolution: ImportConflictResolution; replaceSubjectId?: string }>,
  ) => {
    setSaveError(null);
    setPartialSummary(null);

    const invalidSubject = targetSubjects.find((s) => !s.name.trim());
    if (invalidSubject) {
      setSaveError('Every selected subject needs a name before importing.');
      return;
    }

    setSaving(true);
    try {
      const items = buildPayloadItems(targetSubjects, resolutions);
      const response = await bulkImportSubjects(items);

      const conflictRows = response.results.filter((r) => r.status === 'conflict');
      const errorRows = response.results.filter((r) => r.status === 'error');

      if (conflictRows.length > 0) {
        // Keep already-imported subjects deselected so resolving conflicts doesn't re-send them
        const importedIds = new Set(
          response.results
            .filter((r) => r.status === 'created' || r.status === 'replaced' || r.status === 'skipped')
            .map((r) => r.clientId),
        );
        if (importedIds.size > 0) {
          setSubjects((prev) =>
            prev.map((s) => (importedIds.has(s.id) ? { ...s, selected: false } : s)),
          );
        }
        setConflicts(conflictRows);
        setConflictModalOpen(true);
        if (errorRows.length > 0) {
          setPartialSummary(errorRows);
        }
        return;
      }

      setConflictModalOpen(false);
      setConflicts([]);

      if (errorRows.length > 0) {
        setPartialSummary(response.results);
        showToast(
          `Imported ${response.summary.created + response.summary.replaced} subject(s); ${errorRows.length} failed.`,
          'error',
        );
        return;
      }

      const parts: string[] = [];
      if (response.summary.created > 0) parts.push(`${response.summary.created} added`);
      if (response.summary.replaced > 0) parts.push(`${response.summary.replaced} updated`);
      if (response.summary.skipped > 0) parts.push(`${response.summary.skipped} skipped`);
      showToast(`Syllabus import complete: ${parts.join(', ')}.`, 'success');
      navigate('/subjects', { replace: true });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not import selected subjects.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportSelected = () => {
    const selected = subjects.filter((s) => s.selected);
    if (selected.length === 0) {
      setSaveError('Select at least one subject to import.');
      return;
    }
    void executeImport(selected);
  };

  const handleResolveConflicts = (
    resolutions: Record<string, { resolution: ImportConflictResolution; replaceSubjectId?: string }>,
  ) => {
    const conflictIds = new Set(Object.keys(resolutions));
    const toRetry = subjects.filter((s) => conflictIds.has(s.id));
    void executeImport(toRetry, resolutions);
  };

  const handleJumpToPage = (page: number) => {
    setPreviewPage(page);
    setShowPdfPanel(true);
    setMobileTab('pdf');
  };

  const hasPdf = Boolean(pdfBytes);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            to="/subjects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Subjects
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[var(--text-main)]">Import Syllabus</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Extract single or multi-subject syllabi locally in your browser — preserving subjects,
            units, main topics, subtopics, and metadata.
          </p>
        </div>

        {step === 2 && hasPdf && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPdfPanel((v) => !v)}
            className="hidden lg:inline-flex"
          >
            {showPdfPanel ? (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Hide PDF
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                Show PDF
              </>
            )}
          </Button>
        )}
      </div>

      {/* 3-step indicator */}
      <ol className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Import progress">
        {[
          { num: 1, label: 'Upload or paste' },
          { num: 2, label: 'Review hierarchy' },
          { num: 3, label: 'Save & track' },
        ].map((item) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <li
              key={item.num}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold sm:text-sm',
                active
                  ? 'border-[#6C5CE7] bg-[#6C5CE7]/8 text-[#6C5CE7]'
                  : done
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
                    : 'border-[var(--border-color)] bg-[var(--surface-card)] text-[var(--text-muted)]',
              )}
            >
              <span
                className={cn(
                  'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]',
                  active
                    ? 'bg-[#6C5CE7] text-white'
                    : done
                      ? 'bg-emerald-500 text-white'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]',
                )}
              >
                {item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </li>
          );
        })}
      </ol>

      {/* STEP 1: Input */}
      {step === 1 && (
        <Card className="p-5 sm:p-6">
          <div
            role="tablist"
            aria-label="Syllabus import method"
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {[
              { id: 'pdf' as const, label: 'Upload Digital PDF', icon: FileUp, hint: 'Max 10 MB · Multi-subject ready' },
              { id: 'paste' as const, label: 'Paste Syllabus Text', icon: FileText, hint: 'Copy from portal or doc' },
              { id: 'manual' as const, label: 'Manual Entry', icon: PenLine, hint: 'Build subjects yourself' },
            ].map(({ id, label, icon: Icon, hint }) => {
              const selected = method === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setMethod(id);
                    setInputError(null);
                    setOcrWarning(null);
                  }}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                    selected
                      ? 'border-[#6C5CE7] bg-[#6C5CE7]/8 ring-1 ring-[#6C5CE7]/25'
                      : 'border-[var(--border-color)] bg-[var(--surface-bg)]/50 hover:bg-[var(--surface-subtle)]',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      selected
                        ? 'bg-[#6C5CE7] text-white'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-main)]">{label}</p>
                    <p className="text-xs text-[var(--text-muted)]">{hint}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {inputError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{inputError}</span>
            </div>
          )}

          {ocrWarning && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Scanned PDF detected — OCR required</p>
                <p className="mt-0.5 text-xs opacity-90">{ocrWarning}</p>
              </div>
            </div>
          )}

          {method === 'pdf' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={cn(
                'mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors',
                dragActive
                  ? 'border-[#6C5CE7] bg-[#6C5CE7]/8'
                  : 'border-[var(--border-color)] bg-[var(--surface-bg)]/50',
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                  e.target.value = '';
                }}
              />
              {extracting ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-[#6C5CE7]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
                    Analyzing layout &amp; extracting structure from {selectedFileName}…
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Processed locally in your browser using PDF.js.
                  </p>
                </>
              ) : (
                <>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
                    <Upload className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
                    Drop your syllabus PDF here, or click to browse
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Supports single-subject &amp; multi-subject digital PDFs · Max 10 MB · Never
                    uploaded externally
                  </p>
                  <Button
                    variant="outline"
                    size="md"
                    className="mt-4"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose PDF file
                  </Button>
                </>
              )}
            </div>
          )}

          {method === 'paste' && (
            <div className="mt-5">
              <label
                htmlFor="syllabus-paste-area"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
              >
                Syllabus text
              </label>
              <textarea
                id="syllabus-paste-area"
                rows={12}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setExtractedPages(undefined);
                  setStructuredPages(undefined);
                  setPdfBytes(null);
                  if (inputError) setInputError(null);
                }}
                placeholder={`Subject: Discrete Mathematics\n\nUNIT I - Mathematical Logic\nPropositions, Truth Tables, Implication, Equivalence, Predicates, Quantifiers, Rules of Inference.\n\nUNIT II - Sets and Relations\nSets, Relations, Functions, Partial Ordering, Equivalence Relations, Hasse Diagrams.`}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-main)] placeholder:text-[var(--text-muted)]/60 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
              />
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Supports `UNIT I`, `UNIT-1`, `UNIT: 1`, `Chapter 1`, `Module III`, teaching hours,
                multiple subjects, bullets, and commas inside parentheses.
              </p>
            </div>
          )}

          {method === 'manual' && (
            <div className="mt-5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/50 p-4 text-sm text-[var(--text-muted)]">
              Skip automatic parsing and start straight with an editable subject editor where you
              can add subjects, units, main topics, and subtopics manually.
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
            <Link to="/subjects">
              <Button variant="outline">Cancel</Button>
            </Link>
            {method !== 'pdf' && (
              <Button onClick={() => void handleAnalyzeClick()}>
                {method === 'manual' ? 'Continue to Editor' : 'Analyze Syllabus'}
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* STEP 2: Hierarchical Review + Optional Side-by-Side PDF */}
      {step === 2 && (
        <div className="space-y-4">
          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{saveError}</span>
            </div>
          )}

          {partialSummary && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-900"
            >
              <p className="font-semibold">Import summary (some subjects need attention)</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                {partialSummary.map((item) => (
                  <li key={item.clientId}>
                    <strong>{item.name}:</strong> {item.status}
                    {item.message ? ` — ${item.message}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Mobile Tabs when PDF is available */}
          {hasPdf && (
            <div
              role="tablist"
              aria-label="Review view mode"
              className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1 lg:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'extracted'}
                onClick={() => setMobileTab('extracted')}
                className={cn(
                  'rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer',
                  mobileTab === 'extracted'
                    ? 'bg-white text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]',
                )}
              >
                Extracted Syllabus
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'pdf'}
                onClick={() => setMobileTab('pdf')}
                className={cn(
                  'rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer',
                  mobileTab === 'pdf'
                    ? 'bg-white text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]',
                )}
              >
                Original PDF (p.{previewPage})
              </button>
            </div>
          )}

          <div
            className={cn(
              'grid grid-cols-1 gap-5',
              hasPdf && showPdfPanel && 'lg:grid-cols-[minmax(320px,0.42fr)_1fr] lg:items-start',
            )}
          >
            {hasPdf && showPdfPanel && (
              <div
                className={cn(
                  'lg:sticky lg:top-20',
                  mobileTab !== 'pdf' && 'hidden lg:block',
                )}
              >
                <PdfPagePreview
                  fileData={pdfBytes}
                  fileName={selectedFileName}
                  pageNumber={previewPage}
                  pageCount={pdfPageCount}
                  onPageChange={setPreviewPage}
                />
              </div>
            )}

            <div className={cn(hasPdf && mobileTab !== 'extracted' && 'hidden lg:block')}>
              <SyllabusPreview
                subjects={subjects}
                subjectColors={subjectColors}
                warnings={docMeta.warnings}
                university={docMeta.university}
                degree={docMeta.degree}
                semester={docMeta.semester}
                saving={saving}
                hasPdfPreview={hasPdf}
                onChangeSubjects={setSubjects}
                onChangeColor={(subjectId, color) =>
                  setSubjectColors((prev) => ({ ...prev, [subjectId]: color }))
                }
                onJumpToPage={handleJumpToPage}
                onCancel={() => navigate('/subjects')}
                onReanalyze={
                  rawText.trim() || structuredPages?.length
                    ? () => {
                        setStep(1);
                        if (!hasPdf) setMethod('paste');
                      }
                    : undefined
                }
                onImportSelected={handleImportSelected}
              />
            </div>
          </div>
        </div>
      )}

      <ImportConflictModal
        open={conflictModalOpen}
        conflicts={conflicts}
        submitting={saving}
        onClose={() => setConflictModalOpen(false)}
        onConfirm={handleResolveConflicts}
      />
    </div>
  );
}

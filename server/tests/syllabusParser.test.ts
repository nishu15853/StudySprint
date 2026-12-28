import { describe, expect, it } from 'vitest';
import {
  computeSubjectProgress,
  extractSubtopicsFromDescription,
  parseStructuredSyllabus,
  parseSyllabusText,
  splitOutsideParentheses,
} from '../../src/utils/syllabusParser.js';
import type { StructuredPdfLine, StructuredPdfPage } from '../../src/types/syllabus.js';

function makeLine(
  pageNumber: number,
  y: number,
  text: string,
  opts: {
    fontSize?: number;
    bold?: boolean;
    gapBefore?: number;
    pageHeight?: number;
    isTopBand?: boolean;
    isBottomBand?: boolean;
  } = {},
): StructuredPdfLine {
  const pageHeight = opts.pageHeight ?? 842;
  const fontSize = opts.fontSize ?? 12;
  const bold = opts.bold ?? false;
  return {
    pageNumber,
    y,
    x: 40,
    endX: 540,
    text,
    fontSize,
    maxFontSize: fontSize,
    bold,
    allBold: bold,
    italic: false,
    segments: [{ text, x: 40, endX: 540, fontSize, bold, italic: false }],
    gapBefore: opts.gapBefore ?? 14,
    pageHeight,
    pageWidth: 595,
    isTopBand: opts.isTopBand ?? y >= pageHeight * 0.91,
    isBottomBand: opts.isBottomBand ?? y <= pageHeight * 0.08,
  };
}

function makePage(pageNumber: number, lines: StructuredPdfLine[]): StructuredPdfPage {
  return {
    pageNumber,
    width: 595,
    height: 842,
    lines,
    rawText: lines.map((l) => l.text).join('\n'),
  };
}

const DISCRETE_MATH_SYLLABUS = `Subject: Discrete Mathematics

UNIT I - Mathematical Logic
Propositions, Truth Tables, Implication, Equivalence,
Predicates, Quantifiers, Rules of Inference.

UNIT II - Sets and Relations
Sets, Relations, Functions, Partial Ordering,
Equivalence Relations, Hasse Diagrams.

UNIT III - Algebraic Structures
Semigroups, Monoids, Groups, Subgroups,
Normal Subgroups, Rings, Integral Domains, Fields.

UNIT IV - Graph Theory
Graph Terminology, Eulerian Graphs, Hamiltonian Graphs,
Graph Coloring, Planar Graphs, Trees, Spanning Trees.`;

describe('Rule-based Syllabus Parser', () => {
  it('parses the Discrete Mathematics example into exactly 4 units and 28 topics without inventing topics', () => {
    const result = parseSyllabusText(DISCRETE_MATH_SYLLABUS);

    expect(result.hasDetectedHeadings).toBe(true);
    expect(result.subjectName).toBe('Discrete Mathematics');
    expect(result.units).toHaveLength(4);

    expect(result.units[0].number).toBe('I');
    expect(result.units[0].title).toBe('Mathematical Logic');
    expect(result.units[0].topics.map((t) => t.title)).toEqual([
      'Propositions',
      'Truth Tables',
      'Implication',
      'Equivalence',
      'Predicates',
      'Quantifiers',
      'Rules of Inference',
    ]);

    expect(result.units[1].number).toBe('II');
    expect(result.units[1].title).toBe('Sets and Relations');
    expect(result.units[1].topics).toHaveLength(6);

    expect(result.units[2].number).toBe('III');
    expect(result.units[2].title).toBe('Algebraic Structures');
    expect(result.units[2].topics).toHaveLength(8);

    expect(result.units[3].number).toBe('IV');
    expect(result.units[3].title).toBe('Graph Theory');
    expect(result.units[3].topics).toHaveLength(7);

    const totalTopics = result.units.reduce((sum, u) => sum + u.topics.length, 0);
    expect(totalTopics).toBe(28);
  });

  it('recognizes numeric, hyphenated, colon, chapter, and module heading formats', () => {
    const input = `Course Code: CS301
UNIT-1: Greedy Methods
Activity Selection, Fractional Knapsack.

Chapter 2
Dynamic Programming
Memoization; Tabulation.

MODULE III - Graph Algorithms
• BFS
• DFS
• Dijkstra’s Algorithm`;

    const result = parseSyllabusText(input);
    expect(result.subjectCode).toBe('CS301');
    expect(result.units).toHaveLength(3);
    expect(result.units[0].number).toBe('1');
    expect(result.units[0].title).toBe('Greedy Methods');
    expect(result.units[1].number).toBe('2');
    expect(result.units[1].title).toBe('Dynamic Programming');
    expect(result.units[2].number).toBe('III');
    expect(result.units[2].title).toBe('Graph Algorithms');
    expect(result.units[2].topics.map((t) => t.title)).toEqual([
      'BFS',
      'DFS',
      'Dijkstra’s Algorithm',
    ]);
  });

  it('does not split commas inside parentheses', () => {
    const parts = splitOutsideParentheses(
      'Trees (Binary, AVL, B-Trees), Graph Coloring, Sorting (Merge, Quick)',
    );
    expect(parts).toEqual([
      'Trees (Binary, AVL, B-Trees)',
      'Graph Coloring',
      'Sorting (Merge, Quick)',
    ]);
  });

  it('strips repeated running headers and footers across multi-page PDF text', () => {
    const page1 = `University Syllabus 2026
UNIT I - Basics
Alpha, Beta.
Page 1 of 2`;
    const page2 = `University Syllabus 2026
UNIT II - Advanced
Gamma, Delta.
Page 2 of 2`;

    const result = parseSyllabusText(`${page1}\n\n${page2}`, { pages: [page1, page2] });
    expect(result.removedHeaders).toContain('University Syllabus 2026');
    expect(result.units).toHaveLength(2);
    expect(result.units[0].topics.map((t) => t.title)).toEqual(['Alpha', 'Beta']);
    expect(result.units[1].topics.map((t) => t.title)).toEqual(['Gamma', 'Delta']);
  });

  it('handles empty input and missing unit headings safely for manual organization', () => {
    const empty = parseSyllabusText('   \n  ');
    expect(empty.units).toHaveLength(0);
    expect(empty.warnings.length).toBeGreaterThan(0);

    const noHeadings = parseSyllabusText('Variables, Loops, Functions, Recursion.');
    expect(noHeadings.hasDetectedHeadings).toBe(false);
    expect(noHeadings.units).toHaveLength(1);
    expect(noHeadings.units[0].flaggedForReview).toBe(true);
    expect(noHeadings.units[0].topics).toHaveLength(4);
  });

  it('computes progress safely for zero-topic and populated subjects', () => {
    expect(computeSubjectProgress([])).toEqual({
      totalTopics: 0,
      completedTopics: 0,
      progressPercent: 0,
    });

    const parsed = parseSyllabusText('UNIT 1 - Test\nA, B, C, D.');
    parsed.units[0].topics[0].status = 'completed';
    expect(computeSubjectProgress(parsed.units)).toEqual({
      totalTopics: 4,
      completedTopics: 1,
      progressPercent: 25,
    });
  });

  it('regression: parses Discrete Mathematics syllabus with Unicode en-dash (–) headings into 4 units and 28 topics', () => {
    const enDashSyllabus = `Subject: Discrete Mathematics

UNIT I – Mathematical Logic
Propositions, Truth Tables, Implication, Equivalence,
Predicates, Quantifiers, Rules of Inference.

UNIT II – Sets and Relations
Sets, Relations, Functions, Partial Ordering,
Equivalence Relations, Hasse Diagrams.

UNIT III – Algebraic Structures
Semigroups, Monoids, Groups, Subgroups,
Normal Subgroups, Rings, Integral Domains, Fields.

UNIT IV – Graph Theory
Graph Terminology, Eulerian Graphs, Hamiltonian Graphs,
Graph Coloring, Planar Graphs, Trees, Spanning Trees.`;

    const result = parseSyllabusText(enDashSyllabus);
    expect(result.hasDetectedHeadings).toBe(true);
    expect(result.subjectName).toBe('Discrete Mathematics');
    expect(result.units).toHaveLength(4);
    expect(result.units.reduce((sum, u) => sum + u.topics.length, 0)).toBe(28);
  });

  it('flags empty units and malformed punctuation gracefully without crashing', () => {
    const malformed = `UNIT I - Empty Unit

UNIT II - Stray Punctuation
,,, ;;;  ...`;

    const result = parseSyllabusText(malformed);
    expect(result.units).toHaveLength(2);
    expect(result.units[0].topics).toHaveLength(0);
    expect(result.units[0].flaggedForReview).toBe(true);
    expect(result.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('synthetic multi-subject PDF: extracts 3 subjects, 12 units, 29 main topics with page-relative font scaling and index skipping', async () => {
    // Page 1: Course Index cover page (should be skipped)
    const indexPage = makePage(1, [
      makeLine(1, 803, 'DEMO-UNIV / B.TECH CS / SEMESTER IV', { fontSize: 10, bold: true }),
      makeLine(1, 760, 'Fourth semester syllabus', { fontSize: 26, bold: true }),
      makeLine(1, 710, 'Course index', { fontSize: 15, bold: true }),
      makeLine(1, 680, 'CS 201  Systems Architecture  3-0-2  4  2', { fontSize: 11 }),
      makeLine(1, 660, 'CS 202  Kernel Engineering  3-0-2  4  3', { fontSize: 11 }),
      makeLine(1, 27, 'Semester four / Course syllabi 01 / 04', { fontSize: 10 }),
    ]);

    // Page 2: Subject 1 (12pt body, 4 units, 9 topics)
    const page2 = makePage(2, [
      makeLine(2, 803, 'DEMO-UNIV / B.TECH CS / SEMESTER IV', { fontSize: 10, bold: true }),
      makeLine(2, 763, 'Systems Architecture', { fontSize: 26, bold: true }),
      makeLine(2, 737, 'CS 201 / DCC / 4 credits / L-T-P 3-0-2 / 42 hours', { fontSize: 11 }),
      makeLine(2, 687, 'UNIT I Digital Circuits and Logic 12 hours', { fontSize: 12, bold: true }),
      makeLine(2, 660, 'Logic gates', { fontSize: 12, bold: true }),
      makeLine(2, 645, 'Boolean algebra, universal gates, flip-flops, registers and counters.', { fontSize: 12 }),
      makeLine(2, 610, 'Number systems', { fontSize: 12, bold: true }),
      makeLine(2, 595, 'Binary codes, complements, fixed-point and floating-point arithmetic.', { fontSize: 12 }),
      makeLine(2, 560, 'Register transfers', { fontSize: 12, bold: true }),
      makeLine(2, 545, 'Bus transfer, memory transfer, arithmetic and shift microoperations.', { fontSize: 12 }),
      makeLine(2, 500, 'UNIT II Processor Design 10 hours', { fontSize: 12, bold: true }),
      makeLine(2, 470, 'Instruction cycle', { fontSize: 12, bold: true }),
      makeLine(2, 455, 'Opcode formats, timing control, interrupts and addressing modes.', { fontSize: 12 }),
      makeLine(2, 420, 'Control unit', { fontSize: 12, bold: true }),
      makeLine(2, 405, 'Hardwired control, microprogrammed control, RISC and CISC.', { fontSize: 12 }),
      makeLine(2, 360, 'UNIT III Pipelining 10 hours', { fontSize: 12, bold: true }),
      makeLine(2, 330, 'Pipeline stages', { fontSize: 12, bold: true }),
      makeLine(2, 315, 'Instruction pipelining, hazards, vector processing and arrays.', { fontSize: 12 }),
      makeLine(2, 280, 'Arithmetic algorithms', { fontSize: 12, bold: true }),
      makeLine(2, 265, 'Multiplication algorithms, division algorithms and rounding.', { fontSize: 12 }),
      makeLine(2, 220, 'UNIT IV Memory Systems 10 hours', { fontSize: 12, bold: true }),
      makeLine(2, 190, 'Cache hierarchy', { fontSize: 12, bold: true }),
      makeLine(2, 175, 'Direct mapping, associative mapping, virtual memory and paging.', { fontSize: 12 }),
      makeLine(2, 140, 'IO interfaces', { fontSize: 12, bold: true }),
      makeLine(2, 125, 'DMA, priority interrupts and asynchronous transfers.', { fontSize: 12 }),
      makeLine(2, 27, 'Semester four / Course syllabi 02 / 04', { fontSize: 10 }),
    ]);

    // Page 3: Subject 2 (scaled down to 10pt body! 4 units, 12 topics)
    const page3 = makePage(3, [
      makeLine(3, 803, 'DEMO-UNIV / B.TECH CS / SEMESTER IV', { fontSize: 10, bold: true }),
      makeLine(3, 763, 'Kernel Engineering', { fontSize: 26, bold: true }),
      makeLine(3, 737, 'CS 202 / DCC / 4 credits / L-T-P 3-0-2 / 44 hours', { fontSize: 11 }),
      makeLine(3, 687, 'UNIT I Process Fundamentals 11 hours', { fontSize: 12, bold: true }),
      makeLine(3, 662, 'System calls', { fontSize: 10, bold: true, gapBefore: 25 }),
      makeLine(3, 650, 'Layered architecture, kernel modes, traps and virtual machines.', { fontSize: 10 }),
      makeLine(3, 620, 'Threads', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 608, 'User threads, kernel threads, pools and cancellation.', { fontSize: 10 }),
      makeLine(3, 580, 'CPU scheduling', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 568, 'FCFS, SJF, Round Robin, priority and multiprocessor queues.', { fontSize: 10 }),
      makeLine(3, 530, 'UNIT II Concurrency and Memory 11 hours', { fontSize: 12, bold: true }),
      makeLine(3, 505, 'Synchronization', { fontSize: 10, bold: true, gapBefore: 25 }),
      makeLine(3, 493, 'Mutex locks, semaphores, monitors and critical sections.', { fontSize: 10 }),
      makeLine(3, 465, 'Paging', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 453, 'Page tables, TLB, segmentation and swapping.', { fontSize: 10 }),
      makeLine(3, 425, 'Virtual memory', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 413, 'Demand paging, replacement policies and thrashing.', { fontSize: 10 }),
      makeLine(3, 385, 'Deadlocks', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 373, 'Banker algorithm, prevention, avoidance and recovery.', { fontSize: 10 }),
      makeLine(3, 335, 'UNIT III Storage Devices 11 hours', { fontSize: 12, bold: true }),
      makeLine(3, 310, 'Device drivers', { fontSize: 10, bold: true, gapBefore: 25 }),
      makeLine(3, 298, 'Dedicated devices, shared devices and spooling.', { fontSize: 10 }),
      makeLine(3, 270, 'Disk scheduling', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 258, 'SSTF, SCAN, C-SCAN and swap space.', { fontSize: 10 }),
      makeLine(3, 220, 'UNIT IV File Systems 11 hours', { fontSize: 12, bold: true }),
      makeLine(3, 195, 'File models', { fontSize: 10, bold: true, gapBefore: 25 }),
      makeLine(3, 183, 'Symbolic systems, logical views and physical layout.', { fontSize: 10 }),
      makeLine(3, 155, 'Directory design', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 143, 'Tree directories, access control and consistency.', { fontSize: 10 }),
      makeLine(3, 115, 'Allocation methods', { fontSize: 10, bold: true, gapBefore: 20 }),
      makeLine(3, 103, 'Contiguous, linked, indexed and free-space bitmaps.', { fontSize: 10 }),
      makeLine(3, 27, 'Semester four / Course syllabi 03 / 04', { fontSize: 10 }),
    ]);

    // Page 4: Subject 3 (12pt body, 4 units, 8 topics + small footnote)
    const page4 = makePage(4, [
      makeLine(4, 803, 'DEMO-UNIV / B.TECH CS / SEMESTER IV', { fontSize: 10, bold: true }),
      makeLine(4, 763, 'Engineering Ethics', { fontSize: 26, bold: true }),
      makeLine(4, 737, 'HS 204 / AEC / 2 credits / L-T-P 2-0-0 / 35 hours', { fontSize: 11 }),
      makeLine(4, 687, 'UNIT I Foundations 8 hours', { fontSize: 12, bold: true }),
      makeLine(4, 660, 'Core values', { fontSize: 12, bold: true }),
      makeLine(4, 645, 'Integrity, responsibility, empathy and civic duty.', { fontSize: 12 }),
      makeLine(4, 610, 'Self reflection', { fontSize: 12, bold: true }),
      makeLine(4, 595, 'Personal conduct, peer harmony and community impact.', { fontSize: 12 }),
      makeLine(4, 550, 'UNIT II Workplace Conduct 10 hours', { fontSize: 12, bold: true }),
      makeLine(4, 520, 'Team ethics', { fontSize: 12, bold: true }),
      makeLine(4, 505, 'Trust, respect, fairness and constructive feedback.', { fontSize: 12 }),
      makeLine(4, 470, 'Conflict resolution', { fontSize: 12, bold: true }),
      makeLine(4, 455, 'Mediation, negotiation and inclusive communication.', { fontSize: 12 }),
      makeLine(4, 410, 'UNIT III Sustainability 9 hours', { fontSize: 12, bold: true }),
      makeLine(4, 380, 'Ecological balance', { fontSize: 12, bold: true }),
      makeLine(4, 365, 'Renewable systems, low-carbon design and lifecycle checks.', { fontSize: 12 }),
      makeLine(4, 330, 'Responsible consumption', { fontSize: 12, bold: true }),
      makeLine(4, 315, 'Circular manufacturing and waste minimization.', { fontSize: 12 }),
      makeLine(4, 270, 'UNIT IV Case Studies 8 hours', { fontSize: 12, bold: true }),
      makeLine(4, 240, 'Data ethics', { fontSize: 12, bold: true }),
      makeLine(4, 225, 'Privacy, fairness, consent and algorithmic accountability.', { fontSize: 12 }),
      makeLine(4, 190, 'Safety reviews', { fontSize: 12, bold: true }),
      makeLine(4, 175, 'Risk assessment, whistleblowing and engineering standards.', { fontSize: 12 }),
      makeLine(4, 110, 'The course sheet lists 3 hours per week alongside L-T-P 2-0-0.', { fontSize: 9, gapBefore: 40 }),
      makeLine(4, 27, 'Semester four / Course syllabi 04 / 04', { fontSize: 10 }),
    ]);

    const doc = await parseStructuredSyllabus({
      rawText: '',
      structuredPages: [indexPage, page2, page3, page4],
    });

    expect(doc.university).toBe('DEMO-UNIV');
    expect(doc.degree).toBe('B.TECH CS');
    expect(doc.semester).toBe('IV');
    expect(doc.subjects).toHaveLength(3);
    expect(doc.subjects.map((s) => s.code)).toEqual(['CS 201', 'CS 202', 'HS 204']);
    expect(doc.subjects.map((s) => s.credits)).toEqual([4, 4, 2]);
    expect(doc.subjects.map((s) => s.totalHours)).toEqual([42, 44, 35]);
    expect(doc.subjects.map((s) => s.units.length)).toEqual([4, 4, 4]);
    expect(doc.subjects.map((s) => s.units.reduce((a, u) => a + u.topics.length, 0))).toEqual([9, 12, 8]);
    // Footnote isolated into subject description, not glued to last topic
    expect(doc.subjects[2].units[3].topics[1].originalDescription).not.toContain('course sheet');
    expect(doc.subjects[2].description).toContain('course sheet');
    // Headers/footers never appear inside topic titles
    const allTopics = doc.subjects.flatMap((s) => s.units.flatMap((u) => u.topics.map((t) => t.title)));
    expect(allTopics.some((t) => /DEMO-UNIV|Course syllabi|credits|L-T-P/i.test(t))).toBe(false);
  });

  it('supports multi-page subjects and multiple subjects on a single page', async () => {
    const multiPage1 = makePage(1, [
      makeLine(1, 760, 'Algorithms', { fontSize: 24, bold: true }),
      makeLine(1, 730, 'CS 310 / 4 credits', { fontSize: 11 }),
      makeLine(1, 690, 'UNIT I Divide and Conquer 8 hours', { fontSize: 12, bold: true }),
      makeLine(1, 665, 'Sorting', { fontSize: 12, bold: true }),
      makeLine(1, 650, 'Merge sort, quick sort and recurrence relations.', { fontSize: 12 }),
    ]);
    const multiPage2 = makePage(2, [
      makeLine(2, 690, 'UNIT II Dynamic Programming 10 hours', { fontSize: 12, bold: true }),
      makeLine(2, 665, 'Optimization', { fontSize: 12, bold: true }),
      makeLine(2, 650, 'Knapsack, matrix chain multiplication and LCS.', { fontSize: 12 }),
      // Second subject starts on same page
      makeLine(2, 520, 'Computer Networks', { fontSize: 24, bold: true }),
      makeLine(2, 490, 'CS 312 / 3 credits', { fontSize: 11 }),
      makeLine(2, 450, 'UNIT I Physical Layer 6 hours', { fontSize: 12, bold: true }),
      makeLine(2, 425, 'Transmission media', { fontSize: 12, bold: true }),
      makeLine(2, 410, 'Twisted pair, coaxial cable and optical fiber.', { fontSize: 12 }),
    ]);

    const doc = await parseStructuredSyllabus({ rawText: '', structuredPages: [multiPage1, multiPage2] });
    expect(doc.subjects).toHaveLength(2);
    expect(doc.subjects[0].name).toBe('Algorithms');
    expect(doc.subjects[0].sourcePages).toEqual([1, 2]);
    expect(doc.subjects[0].units).toHaveLength(2);
    expect(doc.subjects[1].name).toBe('Computer Networks');
    expect(doc.subjects[1].units).toHaveLength(1);
    expect(doc.subjects[1].units[0].number).toBe('1');
  });

  it('extracts subtopics safely without splitting parentheses or inventing items', () => {
    const out = extractSubtopicsFromDescription(
      'Trees (Binary, AVL, B-Trees), hashing, graphs and shortest paths.',
      2,
    );
    expect(out.subtopics.map((s) => s.title)).toEqual([
      'Trees (Binary, AVL, B-Trees)',
      'hashing',
      'graphs',
      'shortest paths',
    ]);
    expect(out.subtopics[0].sourcePage).toBe(2);
  });
});

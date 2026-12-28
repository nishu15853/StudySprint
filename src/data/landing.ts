import { FaqItem, FeatureCardItem } from '@/types/studyos';

export const FEATURES: FeatureCardItem[] = [
  {
    id: 'syllabus-import',
    title: 'Smart Syllabus Import',
    description:
      'Extract units and topics locally from digital PDFs (up to 10 MB) or pasted text, edit the preview, and turn it into a live tracker.',
    status: 'available',
    iconName: 'ListChecks',
    route: '/subjects/import',
  },
  {
    id: 'study-rooms',
    title: 'Collaborative Study Rooms',
    description:
      'Create or join private rooms with invite codes, share decoupled syllabus copies, assign tasks on a Kanban board, and share safe links.',
    status: 'available',
    iconName: 'BookOpen',
    route: '/rooms',
  },
  {
    id: 'progress-analytics',
    title: 'Academic Progress Tracking',
    description:
      'Track 4-state syllabus completion, exam readiness percentages, weekly focus minutes, and task completion using real stored records.',
    status: 'available',
    iconName: 'BarChart3',
    route: '/analytics',
  },
  {
    id: 'task-management',
    title: 'Task Management',
    description:
      'Manage personal assignments with Today, Upcoming, Overdue, Completed, and live Assigned-to-Me views synced with MongoDB.',
    status: 'available',
    iconName: 'CheckSquare',
    route: '/tasks',
  },
  {
    id: 'exam-countdown',
    title: 'Exam Countdown',
    description:
      'Track mid-semesters, end-semesters, class tests, and vivas with local-date countdowns and real unit-based preparation progress.',
    status: 'available',
    iconName: 'CalendarClock',
    route: '/exams',
  },
  {
    id: 'smart-notes',
    title: 'Private Notes',
    description:
      'Write clean, private plain-text lecture notes with tags, pinning, grid/list views, and unsaved-changes protection.',
    status: 'available',
    iconName: 'FileText',
    route: '/notes',
  },
  {
    id: 'focus-timer',
    title: 'Focus Timer',
    description:
      'Timestamp-based Pomodoro sessions that stay accurate across tab switches and refreshes, logging focused minutes without duplicates.',
    status: 'available',
    iconName: 'Timer',
    route: '/focus',
  },
  {
    id: 'resource-management',
    title: 'Personal Resource Library',
    description:
      'Personal cross-subject bookmarking is planned. Collaborative room resource libraries are already available inside Study Rooms.',
    status: 'planned',
    iconName: 'FolderArchive',
    route: '/resources',
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Import your syllabus.',
    description:
      'Upload a digital PDF, paste syllabus text, or add units manually. Review and refine every extracted topic before saving.',
  },
  {
    step: '02',
    title: 'Plan & collaborate.',
    description:
      'Schedule tasks and exams, take private notes, run Pomodoro sessions, or invite classmates into private Study Rooms.',
  },
  {
    step: '03',
    title: 'Track real progress.',
    description:
      'Monitor topic completion, exam readiness, and weekly focus minutes calculated strictly from your actual study data.',
  },
] as const;

export const ROADMAP_PHASES = [
  {
    phase: 'Completed',
    label: 'Live',
    title: 'Core Platform & Authentication (Phases 1–2)',
    items: [
      'React 19 + TypeScript + Vite + Tailwind CSS v4 frontend',
      'Express + TypeScript + MongoDB + Mongoose backend',
      'Argon2id hashing, HttpOnly cookie sessions & CSRF protection',
      'Clean light-mode design system & non-destructive legacy migration',
    ],
  },
  {
    phase: 'Completed',
    label: 'Live',
    title: 'Syllabus, Collaboration & Productivity (Phases 3–5)',
    items: [
      'Browser-side PDF.js extraction & rule-based syllabus parser',
      'Private Study Rooms, invite codes, shared syllabus & Kanban tasks',
      'Personal tasks, exam countdowns, private notes & Pomodoro timer',
      'Live Recharts analytics with lazy-loaded route bundles',
    ],
  },
  {
    phase: 'Upcoming',
    label: 'SWOC Issues',
    title: 'Community Contribution Opportunities',
    items: [
      'Personal resource library & global search',
      'Real-time room updates (Socket.IO) & drag-and-drop Kanban',
      'OCR for scanned PDFs, flashcards & spaced repetition',
      'Calendar sync, offline sync & Google OAuth',
    ],
  },
] as const;

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'free',
    question: 'Is StudySprint free?',
    answer:
      'Yes. StudySprint is a free, open-source academic productivity platform licensed under the MIT License for university students and Script Winter of Code (SWOC) contributors.',
  },
  {
    id: 'storage',
    question: 'Where is my data stored?',
    answer:
      'When signed in, your account, profile, subjects, syllabi, tasks, examinations, notes, focus sessions, and study rooms are stored in MongoDB using secure HttpOnly cookie sessions. In Guest Mode, data stays only in your browser localStorage and is never automatically merged into an account.',
  },
  {
    id: 'no-account',
    question: 'Can I use StudySprint without creating an account?',
    answer:
      'Yes, partially. You can choose Continue in Guest Mode on the login page to use local-only subjects, syllabus import, and the quick revision tracker (preserving any legacy studySprint.v1 records). Collaborative Study Rooms, profile sync, and MongoDB-backed productivity modules require an account.',
  },
  {
    id: 'contribute',
    question: 'How can I contribute?',
    answer:
      'StudySprint welcomes student contributors of all levels for SWOC. Review CONTRIBUTING.md, ISSUES.md, docs/ARCHITECTURE.md, and PROJECT_AUDIT.md in the repository for setup steps, architecture notes, and open enhancement ideas.',
  },
  {
    id: 'ai-features',
    question: 'Are AI or OCR features available?',
    answer:
      'No. Syllabus parsing runs deterministically in your browser using rule-based text extraction via PDF.js without external AI APIs or server PDF uploads. Scanned image-only PDFs display an OCR-required notice; AI and OCR support are reserved as future open-source issues.',
  },
];

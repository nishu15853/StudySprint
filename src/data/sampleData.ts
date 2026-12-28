import {
  ActivityItem,
  ExamItem,
  RevisionTopic,
  StudyPlanBlock,
  StudyTask,
  Subject,
} from '@/types/studyos';
import { relativeDateFromNow } from '@/utils/date';

const nowIso = () => new Date().toISOString();

export const STARTER_REVISION_TOPICS: RevisionTopic[] = [
  {
    id: 'starter-1',
    title: 'Trace Dijkstra’s algorithm',
    course: 'DAA',
    done: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    isSample: true,
  },
  {
    id: 'starter-2',
    title: 'Practice Hasse diagrams',
    course: 'Discrete Mathematics',
    done: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    isSample: true,
  },
  {
    id: 'starter-3',
    title: 'Review boundary value analysis',
    course: 'Software Testing',
    done: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    isSample: true,
  },
];

export function createSampleWorkspaceData(): {
  subjects: Subject[];
  tasks: StudyTask[];
  exams: ExamItem[];
  studyPlan: StudyPlanBlock[];
  activity: ActivityItem[];
} {
  const now = new Date();
  const minusMinutes = (mins: number) => new Date(now.getTime() - mins * 60_000).toISOString();

  return {
    subjects: [
      {
        id: 'subj-daa',
        name: 'Design & Analysis of Algorithms',
        code: 'CS301',
        color: '#6C5CE7',
        completedUnits: 4,
        totalUnits: 6,
        credits: 4,
        instructor: 'Sample Faculty',
        isSample: true,
      },
      {
        id: 'subj-dm',
        name: 'Discrete Mathematics',
        code: 'MA204',
        color: '#8B5CF6',
        completedUnits: 3,
        totalUnits: 5,
        credits: 4,
        instructor: 'Sample Faculty',
        isSample: true,
      },
      {
        id: 'subj-st',
        name: 'Software Testing',
        code: 'CS312',
        color: '#10B981',
        completedUnits: 5,
        totalUnits: 6,
        credits: 3,
        instructor: 'Sample Faculty',
        isSample: true,
      },
      {
        id: 'subj-os',
        name: 'Operating Systems',
        code: 'CS305',
        color: '#F59E0B',
        completedUnits: 2,
        totalUnits: 5,
        credits: 4,
        instructor: 'Sample Faculty',
        isSample: true,
      },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Solve 5 greedy algorithm practice problems',
        subjectCode: 'CS301',
        dueLabel: 'Today',
        priority: 'high',
        completed: false,
        isSample: true,
      },
      {
        id: 'task-2',
        title: 'Draft lab notes on equivalence partitioning',
        subjectCode: 'CS312',
        dueLabel: 'Tomorrow',
        priority: 'medium',
        completed: false,
        isSample: true,
      },
      {
        id: 'task-3',
        title: 'Summarize CPU scheduling algorithms',
        subjectCode: 'CS305',
        dueLabel: 'In 3 days',
        priority: 'medium',
        completed: false,
        isSample: true,
      },
      {
        id: 'task-4',
        title: 'Complete relation & lattice worksheet',
        subjectCode: 'MA204',
        dueLabel: 'Completed',
        priority: 'low',
        completed: true,
        isSample: true,
      },
    ],
    exams: [
      {
        id: 'exam-1',
        title: 'Mid-Semester Assessment',
        subjectCode: 'CS301',
        dateISO: relativeDateFromNow(6),
        room: 'Block A · 204',
        weight: '25%',
        isSample: true,
      },
      {
        id: 'exam-2',
        title: 'Unit Quiz 2',
        subjectCode: 'MA204',
        dateISO: relativeDateFromNow(11),
        room: 'Hall B · 108',
        weight: '10%',
        isSample: true,
      },
      {
        id: 'exam-3',
        title: 'Practical Viva',
        subjectCode: 'CS312',
        dateISO: relativeDateFromNow(18),
        room: 'Lab 3',
        weight: '20%',
        isSample: true,
      },
    ],
    studyPlan: [
      {
        id: 'plan-1',
        timeRange: '09:00 – 10:15',
        title: 'Shortest path dry runs',
        subjectCode: 'CS301',
        durationMinutes: 75,
        completed: true,
        isSample: true,
      },
      {
        id: 'plan-2',
        timeRange: '11:00 – 12:00',
        title: 'Hasse diagram exercises',
        subjectCode: 'MA204',
        durationMinutes: 60,
        completed: false,
        isSample: true,
      },
      {
        id: 'plan-3',
        timeRange: '16:30 – 17:30',
        title: 'Deadlock prevention revision',
        subjectCode: 'CS305',
        durationMinutes: 60,
        completed: false,
        isSample: true,
      },
    ],
    activity: [
      {
        id: 'act-1',
        title: 'Sample workspace initialized',
        detail: 'Optional starter topics are loaded for quick exploration.',
        timestamp: minusMinutes(12),
        type: 'sample',
      },
      {
        id: 'act-2',
        title: 'Starter revision topic marked done',
        detail: 'Review boundary value analysis (Software Testing)',
        timestamp: minusMinutes(45),
        type: 'topic',
      },
    ],
  };
}

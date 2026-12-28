export type PersonalTaskPriority = 'low' | 'medium' | 'high';
export type PersonalTaskStatus = 'todo' | 'in_progress' | 'completed';

export type ExamType =
  | 'mid_semester'
  | 'end_semester'
  | 'class_test'
  | 'practical'
  | 'viva'
  | 'assignment_deadline'
  | 'other';

export interface PersonalTask {
  id: string;
  title: string;
  description: string;
  subjectId: string | null;
  subjectName: string;
  subjectColor: string;
  topicId: string | null;
  topicTitle: string;
  priority: PersonalTaskPriority;
  dueDate: string | null;
  status: PersonalTaskStatus;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Examination {
  id: string;
  name: string;
  subjectId: string | null;
  subjectName: string;
  subjectColor: string;
  type: ExamType;
  date: string;
  startTime: string;
  durationMinutes: number;
  venue: string;
  maxMarks: number | null;
  instructions: string;
  unitIds: string[];
  totalSelectedTopics: number;
  completedSelectedTopics: number;
  preparationPercent: number;
  daysRemaining: number;
  isToday: boolean;
  isPast: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalNote {
  id: string;
  title: string;
  content: string;
  subjectId: string | null;
  subjectName: string;
  subjectColor: string;
  unitId: string | null;
  topicId: string | null;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  clientSessionId: string;
  subjectId: string | null;
  subjectName: string;
  taskId: string | null;
  taskTitle: string;
  startedAt: string;
  endedAt: string;
  focusedSeconds: number;
  plannedSeconds: number;
  createdAt: string;
}

export interface AnalyticsSummary {
  syllabus: {
    totalSubjects: number;
    totalTopics: number;
    completedTopics: number;
    inProgressTopics: number;
    needsRevisionTopics: number;
    notStartedTopics: number;
    overallPercent: number;
    bySubject: Array<{
      id: string;
      name: string;
      code: string;
      color: string;
      completed: number;
      inProgress: number;
      needsRevision: number;
      notStarted: number;
      total: number;
      progressPercent: number;
    }>;
  };
  tasks: {
    total: number;
    completed: number;
    inProgress: number;
    todo: number;
    overdue: number;
    completionPercent: number;
  };
  focus: {
    todaySeconds: number;
    weekSeconds: number;
    totalSessions: number;
    daily: Array<{
      date: string;
      label: string;
      minutes: number;
    }>;
  };
  exams: Array<{
    id: string;
    name: string;
    subjectName: string;
    date: string;
    daysRemaining: number;
    preparationPercent: number;
    totalSelectedTopics: number;
    completedSelectedTopics: number;
  }>;
}

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  mid_semester: 'Mid Semester',
  end_semester: 'End Semester',
  class_test: 'Class Test',
  practical: 'Practical',
  viva: 'Viva',
  assignment_deadline: 'Assignment Deadline',
  other: 'Other',
};


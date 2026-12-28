export type TopicStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision';

export interface SyllabusSubtopic {
  id: string;
  title: string;
  sourcePage?: number;
}

export interface SyllabusTopic {
  id: string;
  title: string;
  originalDescription?: string;
  status: TopicStatus;
  subtopics: string[];
  subtopicItems?: SyllabusSubtopic[];
  sourcePage?: number;
  order: number;
  flaggedForReview: boolean;
  reviewRequired?: boolean;
}

export interface SyllabusUnit {
  id: string;
  number: string;
  title: string;
  hours?: number;
  sourcePage?: number;
  order: number;
  topics: SyllabusTopic[];
  flaggedForReview: boolean;
  reviewRequired?: boolean;
}

export interface AcademicSubject {
  id: string;
  name: string;
  code: string;
  semester: string;
  university?: string;
  degree?: string;
  courseCategory?: string;
  ltp?: string;
  credits?: number;
  totalHours?: number;
  color: string;
  description: string;
  units: SyllabusUnit[];
  totalTopics: number;
  completedTopics: number;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubjectPayload {
  name: string;
  code?: string;
  semester?: string;
  university?: string;
  degree?: string;
  courseCategory?: string;
  ltp?: string;
  credits?: number;
  totalHours?: number;
  color?: string;
  description?: string;
  units?: Array<{
    id?: string;
    number?: string;
    title: string;
    hours?: number;
    sourcePage?: number;
    order?: number;
    flaggedForReview?: boolean;
    reviewRequired?: boolean;
    topics?: Array<{
      id?: string;
      title: string;
      originalDescription?: string;
      status?: TopicStatus;
      subtopics?: string[];
      subtopicItems?: SyllabusSubtopic[];
      sourcePage?: number;
      order?: number;
      flaggedForReview?: boolean;
      reviewRequired?: boolean;
    }>;
  }>;
  allowDuplicate?: boolean;
}

export interface UpdateSubjectPayload {
  name?: string;
  code?: string;
  semester?: string;
  university?: string;
  degree?: string;
  courseCategory?: string;
  ltp?: string;
  credits?: number;
  totalHours?: number;
  color?: string;
  description?: string;
}

export type ImportConflictResolution = 'skip' | 'copy' | 'replace';

export interface BulkImportSubjectItem extends CreateSubjectPayload {
  clientId: string;
  resolution?: ImportConflictResolution;
  replaceSubjectId?: string;
}

export interface BulkImportItemResult {
  clientId: string;
  name: string;
  code: string;
  status: 'created' | 'replaced' | 'skipped' | 'conflict' | 'error';
  subject?: AcademicSubject;
  existingSubject?: {
    id: string;
    name: string;
    code: string;
    semester: string;
    totalTopics: number;
    completedTopics: number;
  };
  preservedCompletedTopics?: number;
  message?: string;
}

export interface BulkImportResponse {
  results: BulkImportItemResult[];
  summary: {
    created: number;
    replaced: number;
    skipped: number;
    conflicts: number;
    errors: number;
  };
}

export interface ParsedSyllabusResult {
  subjectName: string;
  subjectCode: string;
  semester: string;
  units: SyllabusUnit[];
  warnings: string[];
  removedHeaders: string[];
  rawLineCount: number;
  hasDetectedHeadings: boolean;
}

export const SUBJECT_COLORS = [
  { label: 'Indigo', value: '#6C5CE7' },
  { label: 'Violet', value: '#8B5CF6' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Amber', value: '#F59E0B' },
  { label: 'Sky', value: '#0EA5E9' },
  { label: 'Rose', value: '#F43F5E' },
  { label: 'Teal', value: '#14B8A6' },
  { label: 'Slate', value: '#64748B' },
] as const;

export const TOPIC_STATUS_META: Record<
  TopicStatus,
  { label: string; shortLabel: string; tone: 'neutral' | 'primary' | 'success' | 'warning' }
> = {
  not_started: { label: 'Not Started', shortLabel: 'Not started', tone: 'neutral' },
  in_progress: { label: 'In Progress', shortLabel: 'In progress', tone: 'primary' },
  completed: { label: 'Completed', shortLabel: 'Completed', tone: 'success' },
  needs_revision: { label: 'Needs Revision', shortLabel: 'Revision', tone: 'warning' },
};

export type FeatureStatus = 'available' | 'partial' | 'planned';

export interface RevisionTopic {
  id: string;
  title: string;
  course: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface LegacyStudySprintItem {
  title: string;
  course: string;
  done: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: string;
  completedUnits: number;
  totalUnits: number;
  credits: number;
  instructor?: string;
  isSample?: boolean;
}

export type TaskPriority = 'high' | 'medium' | 'low';

export interface StudyTask {
  id: string;
  title: string;
  subjectCode: string;
  dueLabel: string;
  priority: TaskPriority;
  completed: boolean;
  isSample?: boolean;
}

export interface ExamItem {
  id: string;
  title: string;
  subjectCode: string;
  dateISO: string;
  room?: string;
  weight?: string;
  isSample?: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  type: 'topic' | 'migration' | 'sample' | 'system';
}

export interface StudyPlanBlock {
  id: string;
  timeRange: string;
  title: string;
  subjectCode: string;
  durationMinutes: number;
  completed: boolean;
  isSample?: boolean;
}

export interface MigrationMeta {
  checkedAt: string;
  legacyKeyFound: boolean;
  migratedCount: number;
  originalPreserved: boolean;
}

export interface StudyOSState {
  version: 1;
  profileName: string;
  sampleDataEnabled: boolean;
  revisionTopics: RevisionTopic[];
  subjects: Subject[];
  tasks: StudyTask[];
  exams: ExamItem[];
  studyPlan: StudyPlanBlock[];
  activity: ActivityItem[];
  migration: MigrationMeta | null;
}

export type RevisionFilter = 'all' | 'todo' | 'completed';

export interface FeatureCardItem {
  id: string;
  title: string;
  description: string;
  status: FeatureStatus;
  iconName:
    | 'BookOpen'
    | 'ListChecks'
    | 'CheckSquare'
    | 'FileText'
    | 'CalendarClock'
    | 'Timer'
    | 'BarChart3'
    | 'FolderArchive';
  route: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

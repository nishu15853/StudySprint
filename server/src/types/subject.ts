export type TopicStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision';

export interface SubtopicDTO {
  id: string;
  title: string;
  sourcePage?: number;
}

export interface TopicDTO {
  id: string;
  title: string;
  originalDescription: string;
  status: TopicStatus;
  subtopics: string[];
  subtopicItems: SubtopicDTO[];
  sourcePage?: number;
  order: number;
  flaggedForReview: boolean;
  reviewRequired: boolean;
}

export interface UnitDTO {
  id: string;
  number: string;
  title: string;
  hours?: number;
  sourcePage?: number;
  order: number;
  topics: TopicDTO[];
  flaggedForReview: boolean;
  reviewRequired: boolean;
}

export interface SubjectDTO {
  id: string;
  name: string;
  code: string;
  semester: string;
  university: string;
  degree: string;
  courseCategory: string;
  ltp: string;
  credits?: number;
  totalHours?: number;
  color: string;
  description: string;
  units: UnitDTO[];
  totalTopics: number;
  completedTopics: number;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}

export type ImportConflictResolution = 'skip' | 'copy' | 'replace';

export interface BulkImportItemResultDTO {
  clientId: string;
  name: string;
  code: string;
  status: 'created' | 'replaced' | 'skipped' | 'conflict' | 'error';
  subject?: SubjectDTO;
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

export interface BulkImportResponseDTO {
  results: BulkImportItemResultDTO[];
  summary: {
    created: number;
    replaced: number;
    skipped: number;
    conflicts: number;
    errors: number;
  };
}

import {
  ActivityItem,
  ExamItem,
  LegacyStudySprintItem,
  MigrationMeta,
  RevisionTopic,
  StudyOSState,
  StudyPlanBlock,
  StudyTask,
  Subject,
} from '@/types/studyos';
import { createSampleWorkspaceData, STARTER_REVISION_TOPICS } from '@/data/sampleData';

export const STORAGE_KEYS = {
  studyOS: 'studyos.data.v1',
  legacyStudySprint: 'studySprint.v1',
} as const;

export function getStorageKeyForScope(scope: string): string {
  if (scope === 'guest') return STORAGE_KEYS.studyOS;
  // Isolate each authenticated user's local Phase 1 workspace data strictly by account ID
  const safeScope = scope.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${STORAGE_KEYS.studyOS}.${safeScope}`;
}

export interface LoadResult {
  state: StudyOSState;
  storageAvailable: boolean;
  errorMessage: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidLegacyItem(value: unknown): value is LegacyStudySprintItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    typeof value.course === 'string' &&
    value.course.trim().length > 0 &&
    typeof value.done === 'boolean'
  );
}

function isValidRevisionTopic(value: unknown): value is RevisionTopic {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.course === 'string' &&
    typeof value.done === 'boolean' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function isValidSubject(value: unknown): value is Subject {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.code === 'string' &&
    typeof value.color === 'string' &&
    typeof value.completedUnits === 'number' &&
    typeof value.totalUnits === 'number' &&
    typeof value.credits === 'number'
  );
}

function isValidTask(value: unknown): value is StudyTask {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.subjectCode === 'string' &&
    typeof value.dueLabel === 'string' &&
    (value.priority === 'high' || value.priority === 'medium' || value.priority === 'low') &&
    typeof value.completed === 'boolean'
  );
}

function isValidExam(value: unknown): value is ExamItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.subjectCode === 'string' &&
    typeof value.dateISO === 'string'
  );
}

function isValidPlanBlock(value: unknown): value is StudyPlanBlock {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.timeRange === 'string' &&
    typeof value.title === 'string' &&
    typeof value.subjectCode === 'string' &&
    typeof value.durationMinutes === 'number' &&
    typeof value.completed === 'boolean'
  );
}

function isValidActivity(value: unknown): value is ActivityItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.detail === 'string' &&
    typeof value.timestamp === 'string' &&
    (value.type === 'topic' ||
      value.type === 'migration' ||
      value.type === 'sample' ||
      value.type === 'system')
  );
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readLegacyTopics(): {
  found: boolean;
  topics: RevisionTopic[];
  parseError: boolean;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.legacyStudySprint);
    if (raw === null) {
      return { found: false, topics: [], parseError: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { found: true, topics: [], parseError: true };
    }
    const now = new Date().toISOString();
    const migrated: RevisionTopic[] = [];
    for (const item of parsed) {
      if (isValidLegacyItem(item)) {
        migrated.push({
          id: createId('migrated'),
          title: item.title.trim(),
          course: item.course.trim(),
          done: item.done,
          createdAt: now,
          updatedAt: now,
          isSample: false,
        });
      }
    }
    return { found: true, topics: migrated, parseError: false };
  } catch {
    return { found: true, topics: [], parseError: true };
  }
}

function createDefaultState(
  migration: MigrationMeta | null,
  topics: RevisionTopic[],
  includeSample = true,
): StudyOSState {
  const sample = includeSample
    ? createSampleWorkspaceData()
    : { subjects: [], tasks: [], exams: [], studyPlan: [], activity: [] };
  const migrationActivity: ActivityItem[] =
    migration && migration.migratedCount > 0
      ? [
          {
            id: createId('act'),
            title: `Migrated ${migration.migratedCount} topic${migration.migratedCount === 1 ? '' : 's'} from StudySprint`,
            detail: 'Original studySprint.v1 localStorage data was preserved untouched.',
            timestamp: migration.checkedAt,
            type: 'migration',
          },
        ]
      : [];

  return {
    version: 1,
    profileName: 'Student',
    sampleDataEnabled: includeSample,
    revisionTopics: topics,
    subjects: sample.subjects,
    tasks: sample.tasks,
    exams: sample.exams,
    studyPlan: sample.studyPlan,
    activity: [...migrationActivity, ...sample.activity].slice(0, 15),
    migration,
  };
}

export function loadStudyOSStateForScope(scope: string): LoadResult {
  const isGuest = scope === 'guest';
  const storageKey = getStorageKeyForScope(scope);

  if (typeof window === 'undefined') {
    return {
      state: createDefaultState(null, isGuest ? STARTER_REVISION_TOPICS : [], isGuest),
      storageAvailable: false,
      errorMessage: null,
    };
  }

  try {
    const testKey = '__studyos_storage_check__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
  } catch {
    return {
      state: createDefaultState(null, isGuest ? STARTER_REVISION_TOPICS : [], isGuest),
      storageAvailable: false,
      errorMessage: 'Browser storage is unavailable. Changes may be lost on reload.',
    };
  }

  // Try loading existing scoped StudyOS data
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isRecord(parsed) && parsed.version === 1) {
        const state: StudyOSState = {
          version: 1,
          profileName:
            typeof parsed.profileName === 'string' && parsed.profileName.trim()
              ? parsed.profileName.trim().slice(0, 40)
              : 'Student',
          sampleDataEnabled:
            typeof parsed.sampleDataEnabled === 'boolean' ? parsed.sampleDataEnabled : false,
          revisionTopics: Array.isArray(parsed.revisionTopics)
            ? parsed.revisionTopics.filter(isValidRevisionTopic)
            : [],
          subjects: Array.isArray(parsed.subjects) ? parsed.subjects.filter(isValidSubject) : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks.filter(isValidTask) : [],
          exams: Array.isArray(parsed.exams) ? parsed.exams.filter(isValidExam) : [],
          studyPlan: Array.isArray(parsed.studyPlan)
            ? parsed.studyPlan.filter(isValidPlanBlock)
            : [],
          activity: Array.isArray(parsed.activity) ? parsed.activity.filter(isValidActivity) : [],
          migration:
            isRecord(parsed.migration) &&
            typeof parsed.migration.checkedAt === 'string' &&
            typeof parsed.migration.legacyKeyFound === 'boolean' &&
            typeof parsed.migration.migratedCount === 'number' &&
            typeof parsed.migration.originalPreserved === 'boolean'
              ? {
                  checkedAt: parsed.migration.checkedAt,
                  legacyKeyFound: parsed.migration.legacyKeyFound,
                  migratedCount: parsed.migration.migratedCount,
                  originalPreserved: parsed.migration.originalPreserved,
                }
              : null,
        };
        return { state, storageAvailable: true, errorMessage: null };
      }
    }
  } catch {
    if (isGuest) {
      const legacy = readLegacyTopics();
      const migration: MigrationMeta = {
        checkedAt: new Date().toISOString(),
        legacyKeyFound: legacy.found,
        migratedCount: legacy.topics.length,
        originalPreserved: true,
      };
      return {
        state: createDefaultState(
          migration,
          legacy.topics.length > 0 ? legacy.topics : STARTER_REVISION_TOPICS,
          true,
        ),
        storageAvailable: true,
        errorMessage: 'Saved StudySprint data was invalid and could not be loaded. Showing safe defaults.',
      };
    }
    return {
      state: createDefaultState(null, [], false),
      storageAvailable: true,
      errorMessage: 'Saved account local data was invalid and could not be loaded. Showing an empty local workspace.',
    };
  }

  // IMPORTANT: Never auto-associate guest/legacy studySprint.v1 data with an authenticated user account
  if (!isGuest) {
    const cleanAccountState = createDefaultState(null, [], false);
    saveStudyOSStateForScope(scope, cleanAccountState);
    return { state: cleanAccountState, storageAvailable: true, errorMessage: null };
  }

  // Guest mode first launch: safely migrate from studySprint.v1 without deleting it
  const legacy = readLegacyTopics();
  const migration: MigrationMeta = {
    checkedAt: new Date().toISOString(),
    legacyKeyFound: legacy.found,
    migratedCount: legacy.topics.length,
    originalPreserved: true,
  };
  const initialTopics =
    legacy.found && !legacy.parseError && legacy.topics.length > 0
      ? legacy.topics
      : STARTER_REVISION_TOPICS;

  const initialState = createDefaultState(migration, initialTopics, true);
  saveStudyOSStateForScope(scope, initialState);

  return {
    state: initialState,
    storageAvailable: true,
    errorMessage: legacy.parseError
      ? 'Found studySprint.v1, but it could not be parsed cleanly. Original data was kept untouched.'
      : null,
  };
}

export function saveStudyOSStateForScope(scope: string, state: StudyOSState): boolean {
  try {
    window.localStorage.setItem(getStorageKeyForScope(scope), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// Backwards-compatible aliases targeting guest/local mode
export function loadStudyOSState(): LoadResult {
  return loadStudyOSStateForScope('guest');
}

export function saveStudyOSState(state: StudyOSState): boolean {
  return saveStudyOSStateForScope('guest', state);
}

export function hasLegacyStudySprintData(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.legacyStudySprint) !== null;
  } catch {
    return false;
  }
}

export function getLegacyTopicsCount(): number {
  return readLegacyTopics().topics.length;
}

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ActivityItem, StudyOSState } from '@/types/studyos';
import { createSampleWorkspaceData, STARTER_REVISION_TOPICS } from '@/data/sampleData';
import { loadStudyOSStateForScope, saveStudyOSStateForScope } from '@/services/storage';

interface StudyContextValue {
  scopeKey: string;
  isAccountScoped: boolean;
  state: StudyOSState;
  storageAvailable: boolean;
  storageNotice: string | null;
  dismissStorageNotice: () => void;
  addRevisionTopic: (title: string, course: string) => { ok: boolean; error?: string };
  toggleRevisionTopic: (id: string) => void;
  deleteRevisionTopic: (id: string) => void;
  toggleTaskCompletion: (id: string) => void;
  toggleStudyPlanBlock: (id: string) => void;
  setProfileName: (name: string) => void;
  clearSampleData: () => void;
  restoreSampleData: () => void;
  clearRevisionTopics: () => void;
}

export const StudyContext = createContext<StudyContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function appendActivity(
  existing: ActivityItem[],
  title: string,
  detail: string,
  type: ActivityItem['type'],
): ActivityItem[] {
  const entry: ActivityItem = {
    id: makeId('act'),
    title,
    detail,
    timestamp: new Date().toISOString(),
    type,
  };
  return [entry, ...existing].slice(0, 15);
}

export function StudyProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  // Isolate local workspace data strictly per authenticated account ID or guest mode
  const scopeKey = status === 'authenticated' && user ? `user_${user.id}` : 'guest';
  const isAccountScoped = scopeKey !== 'guest';

  const initialLoad = useRef(loadStudyOSStateForScope(scopeKey));
  const [state, setState] = useState<StudyOSState>(initialLoad.current.state);
  const [storageAvailable, setStorageAvailable] = useState(initialLoad.current.storageAvailable);
  const [storageNotice, setStorageNotice] = useState<string | null>(
    initialLoad.current.errorMessage,
  );

  // Track which scope `state` currently belongs to so switching accounts never writes stale data
  const activeScopeRef = useRef(scopeKey);
  const skipNextPersistRef = useRef(true);

  useEffect(() => {
    if (activeScopeRef.current === scopeKey) return;
    activeScopeRef.current = scopeKey;
    skipNextPersistRef.current = true;
    const loaded = loadStudyOSStateForScope(scopeKey);
    setState(loaded.state);
    setStorageAvailable(loaded.storageAvailable);
    setStorageNotice(loaded.errorMessage);
  }, [scopeKey]);

  useEffect(() => {
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }
    const saved = saveStudyOSStateForScope(activeScopeRef.current, state);
    if (!saved) {
      setStorageAvailable(false);
      setStorageNotice('Storage unavailable. Changes may be lost on reload.');
    }
  }, [state]);

  const dismissStorageNotice = useCallback(() => {
    setStorageNotice(null);
  }, []);

  const addRevisionTopic = useCallback((rawTitle: string, rawCourse: string) => {
    const title = rawTitle.trim().slice(0, 90);
    const course = rawCourse.trim().slice(0, 40);
    if (!title || !course) {
      return { ok: false, error: 'Enter both a topic and a subject.' };
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      revisionTopics: [
        {
          id: makeId('topic'),
          title,
          course,
          done: false,
          createdAt: now,
          updatedAt: now,
          isSample: false,
        },
        ...prev.revisionTopics,
      ],
      activity: appendActivity(
        prev.activity,
        'Added revision topic',
        `${title} (${course})`,
        'topic',
      ),
    }));
    return { ok: true };
  }, []);

  const toggleRevisionTopic = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.revisionTopics.find((topic) => topic.id === id);
      if (!target) return prev;
      const nextDone = !target.done;
      return {
        ...prev,
        revisionTopics: prev.revisionTopics.map((topic) =>
          topic.id === id
            ? { ...topic, done: nextDone, updatedAt: new Date().toISOString() }
            : topic,
        ),
        activity: appendActivity(
          prev.activity,
          nextDone ? 'Completed revision topic' : 'Reopened revision topic',
          `${target.title} (${target.course})`,
          'topic',
        ),
      };
    });
  }, []);

  const deleteRevisionTopic = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.revisionTopics.find((topic) => topic.id === id);
      if (!target) return prev;
      return {
        ...prev,
        revisionTopics: prev.revisionTopics.filter((topic) => topic.id !== id),
        activity: appendActivity(
          prev.activity,
          'Deleted revision topic',
          `${target.title} (${target.course})`,
          'topic',
        ),
      };
    });
  }, []);

  const toggleTaskCompletion = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    }));
  }, []);

  const toggleStudyPlanBlock = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      studyPlan: prev.studyPlan.map((block) =>
        block.id === id ? { ...block, completed: !block.completed } : block,
      ),
    }));
  }, []);

  const setProfileName = useCallback((name: string) => {
    const cleaned = name.trim().slice(0, 40) || 'Student';
    setState((prev) => ({ ...prev, profileName: cleaned }));
  }, []);

  const clearSampleData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      sampleDataEnabled: false,
      subjects: prev.subjects.filter((s) => !s.isSample),
      tasks: prev.tasks.filter((t) => !t.isSample),
      exams: prev.exams.filter((e) => !e.isSample),
      studyPlan: prev.studyPlan.filter((p) => !p.isSample),
      revisionTopics: prev.revisionTopics.filter((r) => !r.isSample),
      activity: appendActivity(
        prev.activity,
        'Removed optional sample data',
        'Your personal topics were preserved.',
        'sample',
      ),
    }));
  }, []);

  const restoreSampleData = useCallback(() => {
    const sample = createSampleWorkspaceData();
    setState((prev) => {
      const existingIds = new Set(prev.revisionTopics.map((r) => r.id));
      const starterToAdd = STARTER_REVISION_TOPICS.filter((t) => !existingIds.has(t.id));
      return {
        ...prev,
        sampleDataEnabled: true,
        subjects: sample.subjects,
        tasks: sample.tasks,
        exams: sample.exams,
        studyPlan: sample.studyPlan,
        revisionTopics:
          prev.revisionTopics.length === 0
            ? STARTER_REVISION_TOPICS
            : [...prev.revisionTopics, ...starterToAdd],
        activity: appendActivity(
          prev.activity,
          'Loaded optional sample data',
          'Preview subjects, tasks, exams, and study blocks were added.',
          'sample',
        ),
      };
    });
  }, []);

  const clearRevisionTopics = useCallback(() => {
    setState((prev) => ({
      ...prev,
      revisionTopics: [],
      activity: appendActivity(
        prev.activity,
        'Cleared revision topics',
        'All revision topics were removed from this local scope.',
        'system',
      ),
    }));
  }, []);

  const value = useMemo(
    () => ({
      scopeKey,
      isAccountScoped,
      state,
      storageAvailable,
      storageNotice,
      dismissStorageNotice,
      addRevisionTopic,
      toggleRevisionTopic,
      deleteRevisionTopic,
      toggleTaskCompletion,
      toggleStudyPlanBlock,
      setProfileName,
      clearSampleData,
      restoreSampleData,
      clearRevisionTopics,
    }),
    [
      scopeKey,
      isAccountScoped,
      state,
      storageAvailable,
      storageNotice,
      dismissStorageNotice,
      addRevisionTopic,
      toggleRevisionTopic,
      deleteRevisionTopic,
      toggleTaskCompletion,
      toggleStudyPlanBlock,
      setProfileName,
      clearSampleData,
      restoreSampleData,
      clearRevisionTopics,
    ],
  );

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

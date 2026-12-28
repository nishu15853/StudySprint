import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';
import { subjectService } from '@/services/subjectService';
import type {
  AcademicSubject,
  BulkImportItemResult,
  BulkImportResponse,
  BulkImportSubjectItem,
  CreateSubjectPayload,
  SyllabusTopic,
  SyllabusUnit,
  TopicStatus,
  UpdateSubjectPayload,
} from '@/types/subject';
import { computeSubjectProgress } from '@/utils/syllabusParser';

const GUEST_SUBJECTS_KEY = 'studyos.guestSubjects.v1';

interface SubjectsContextValue {
  subjects: AcademicSubject[];
  loading: boolean;
  error: string | null;
  isDatabaseBacked: boolean;
  refreshSubjects: () => Promise<void>;
  createSubject: (payload: CreateSubjectPayload) => Promise<AcademicSubject>;
  bulkImportSubjects: (items: BulkImportSubjectItem[]) => Promise<BulkImportResponse>;
  updateSubject: (id: string, payload: UpdateSubjectPayload) => Promise<AcademicSubject>;
  deleteSubject: (id: string) => Promise<void>;
  addUnit: (subjectId: string, payload: { number?: string; title: string }) => Promise<AcademicSubject>;
  updateUnit: (
    subjectId: string,
    unitId: string,
    payload: { number?: string; title?: string; flaggedForReview?: boolean },
  ) => Promise<AcademicSubject>;
  deleteUnit: (subjectId: string, unitId: string) => Promise<AcademicSubject>;
  addTopic: (
    subjectId: string,
    unitId: string,
    payload: { title: string; status?: TopicStatus; subtopics?: string[] },
  ) => Promise<AcademicSubject>;
  updateTopic: (
    subjectId: string,
    unitId: string,
    topicId: string,
    payload: { title?: string; status?: TopicStatus; subtopics?: string[]; flaggedForReview?: boolean },
  ) => Promise<AcademicSubject>;
  deleteTopic: (subjectId: string, unitId: string, topicId: string) => Promise<AcademicSubject>;
  reorderTopics: (subjectId: string, unitId: string, topicIds: string[]) => Promise<AcademicSubject>;
}

export const SubjectsContext = createContext<SubjectsContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function hydrateSubject(subject: AcademicSubject): AcademicSubject {
  const { totalTopics, completedTopics, progressPercent } = computeSubjectProgress(subject.units);
  return { ...subject, totalTopics, completedTopics, progressPercent };
}

function loadGuestSubjects(): AcademicSubject[] {
  try {
    const raw = window.localStorage.getItem(GUEST_SUBJECTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is AcademicSubject => typeof item === 'object' && item !== null && 'id' in item && 'name' in item && Array.isArray((item as AcademicSubject).units))
      .map(hydrateSubject);
  } catch {
    return [];
  }
}

function saveGuestSubjects(subjects: AcademicSubject[]): void {
  try {
    window.localStorage.setItem(GUEST_SUBJECTS_KEY, JSON.stringify(subjects));
  } catch {
    // Ignore storage quota errors
  }
}

export function SubjectsProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const isDatabaseBacked = status === 'authenticated' && user !== null;

  const [subjects, setSubjects] = useState<AcademicSubject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshSubjects = useCallback(async () => {
    if (status === 'loading') return;
    if (!isDatabaseBacked) {
      setSubjects(loadGuestSubjects());
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const list = await subjectService.list();
      setSubjects(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load subjects.');
    } finally {
      setLoading(false);
    }
  }, [isDatabaseBacked, status]);

  useEffect(() => {
    void refreshSubjects();
  }, [refreshSubjects]);

  const replaceSubject = useCallback((updated: AcademicSubject) => {
    setSubjects((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      const next = exists
        ? prev.map((s) => (s.id === updated.id ? updated : s))
        : [updated, ...prev];
      return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }, []);

  const mutateGuest = useCallback(
    (updater: (prev: AcademicSubject[]) => AcademicSubject[], targetId: string): AcademicSubject => {
      let updatedTarget: AcademicSubject | undefined;
      setSubjects((prev) => {
        const next = updater(prev).map((s) =>
          s.id === targetId ? hydrateSubject({ ...s, updatedAt: new Date().toISOString() }) : s,
        );
        updatedTarget = next.find((s) => s.id === targetId);
        saveGuestSubjects(next);
        return next;
      });
      if (!updatedTarget) {
        // Fallback read from storage for synchronous return consistency
        const fromDisk = loadGuestSubjects().find((s) => s.id === targetId);
        if (!fromDisk) throw new Error('Subject not found.');
        return fromDisk;
      }
      return updatedTarget;
    },
    [],
  );

  const createSubject = useCallback(
    async (payload: CreateSubjectPayload): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const created = await subjectService.create(payload);
        replaceSubject(created);
        return created;
      }

      // Guest Mode duplicate check matching backend rules
      const current = loadGuestSubjects();
      if (!payload.allowDuplicate) {
        const normName = payload.name.trim().toLowerCase();
        const normCode = (payload.code ?? '').trim().toLowerCase();
        const normSem = (payload.semester ?? '').trim().toLowerCase();
        const dup = current.find(
          (s) =>
            (normCode && s.code.trim().toLowerCase() === normCode) ||
            (s.name.trim().toLowerCase() === normName &&
              s.semester.trim().toLowerCase() === normSem),
        );
        if (dup) {
          throw new ApiError(
            409,
            `A subject matching "${dup.name}" already exists. Rename it or confirm duplicate import.`,
            'DUPLICATE_SUBJECT',
          );
        }
      }

      const now = new Date().toISOString();
      const units: SyllabusUnit[] = (payload.units ?? []).map((u, uIdx) => ({
        id: u.id ?? makeId('unit'),
        number: u.number?.trim() || String(uIdx + 1),
        title: u.title.trim(),
        ...(typeof u.hours === 'number' ? { hours: u.hours } : {}),
        ...(u.sourcePage ? { sourcePage: u.sourcePage } : {}),
        order: u.order ?? uIdx,
        flaggedForReview: Boolean(u.reviewRequired ?? u.flaggedForReview),
        reviewRequired: Boolean(u.reviewRequired ?? u.flaggedForReview),
        topics: (u.topics ?? []).map((t, tIdx): SyllabusTopic => {
          const items =
            t.subtopicItems && t.subtopicItems.length > 0
              ? t.subtopicItems
              : (t.subtopics ?? []).map((title) => ({ id: makeId('subtopic'), title }));
          const flat =
            t.subtopics && t.subtopics.length > 0 ? t.subtopics : items.map((i) => i.title);
          const needsReview = Boolean(t.reviewRequired ?? t.flaggedForReview);
          return {
            id: t.id ?? makeId('topic'),
            title: t.title.trim(),
            originalDescription: (t.originalDescription ?? '').trim(),
            status: t.status ?? 'not_started',
            subtopics: flat,
            subtopicItems: items,
            ...(t.sourcePage ? { sourcePage: t.sourcePage } : {}),
            order: t.order ?? tIdx,
            flaggedForReview: needsReview,
            reviewRequired: needsReview,
          };
        }),
      }));

      const created = hydrateSubject({
        id: makeId('subj'),
        name: payload.name.trim(),
        code: (payload.code ?? '').trim(),
        semester: (payload.semester ?? '').trim(),
        university: (payload.university ?? '').trim(),
        degree: (payload.degree ?? '').trim(),
        courseCategory: (payload.courseCategory ?? '').trim(),
        ltp: (payload.ltp ?? '').trim(),
        ...(typeof payload.credits === 'number' ? { credits: payload.credits } : {}),
        ...(typeof payload.totalHours === 'number' ? { totalHours: payload.totalHours } : {}),
        color: payload.color ?? '#6C5CE7',
        description: (payload.description ?? '').trim(),
        units,
        totalTopics: 0,
        completedTopics: 0,
        progressPercent: 0,
        createdAt: now,
        updatedAt: now,
      });

      const next = [created, ...current];
      saveGuestSubjects(next);
      setSubjects(next);
      return created;
    },
    [isDatabaseBacked, replaceSubject],
  );

  const bulkImportSubjects = useCallback(
    async (items: BulkImportSubjectItem[]): Promise<BulkImportResponse> => {
      if (isDatabaseBacked) {
        const res = await subjectService.bulkImport(items);
        const imported = res.results
          .map((r) => r.subject)
          .filter((s): s is AcademicSubject => Boolean(s));
        if (imported.length > 0) {
          setSubjects((prev) => {
            const byId = new Map(prev.map((s) => [s.id, s]));
            for (const s of imported) byId.set(s.id, s);
            return Array.from(byId.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          });
        }
        return res;
      }

      // Guest mode equivalent with identical conflict resolution semantics
      let current = loadGuestSubjects();
      const results: BulkImportItemResult[] = [];
      const summary = { created: 0, replaced: 0, skipped: 0, conflicts: 0, errors: 0 };

      for (const item of items) {
        const normName = item.name.trim().toLowerCase();
        const normCode = (item.code ?? '').trim().toLowerCase();
        const normSem = (item.semester ?? '').trim().toLowerCase();
        const existing =
          (item.replaceSubjectId ? current.find((s) => s.id === item.replaceSubjectId) : undefined) ??
          current.find(
            (s) =>
              (normCode && s.code.trim().toLowerCase() === normCode) ||
              (s.name.trim().toLowerCase() === normName &&
                s.semester.trim().toLowerCase() === normSem),
          );

        if (existing && !item.resolution && !item.allowDuplicate) {
          results.push({
            clientId: item.clientId,
            name: item.name,
            code: item.code ?? '',
            status: 'conflict',
            existingSubject: {
              id: existing.id,
              name: existing.name,
              code: existing.code,
              semester: existing.semester,
              totalTopics: existing.totalTopics,
              completedTopics: existing.completedTopics,
            },
            message: `Matches existing subject "${existing.name}".`,
          });
          summary.conflicts += 1;
          continue;
        }

        if (existing && item.resolution === 'skip') {
          results.push({
            clientId: item.clientId,
            name: item.name,
            code: item.code ?? '',
            status: 'skipped',
            message: `Skipped — kept existing "${existing.name}".`,
          });
          summary.skipped += 1;
          continue;
        }

        const now = new Date().toISOString();
        const priorStatusMap = new Map<string, TopicStatus>();
        if (existing && item.resolution === 'replace') {
          for (const u of existing.units) {
            for (const t of u.topics) {
              if (t.status !== 'not_started') {
                priorStatusMap.set(t.title.toLowerCase().replace(/\s+/g, ' ').trim(), t.status);
              }
            }
          }
        }

        let preservedCompleted = 0;
        const units: SyllabusUnit[] = (item.units ?? []).map((u, uIdx) => ({
          id: u.id ?? makeId('unit'),
          number: u.number?.trim() || String(uIdx + 1),
          title: u.title.trim(),
          ...(typeof u.hours === 'number' ? { hours: u.hours } : {}),
          ...(u.sourcePage ? { sourcePage: u.sourcePage } : {}),
          order: u.order ?? uIdx,
          flaggedForReview: Boolean(u.reviewRequired ?? u.flaggedForReview),
          reviewRequired: Boolean(u.reviewRequired ?? u.flaggedForReview),
          topics: (u.topics ?? []).map((t, tIdx): SyllabusTopic => {
            const matched = priorStatusMap.get(t.title.toLowerCase().replace(/\s+/g, ' ').trim());
            if (matched === 'completed') preservedCompleted += 1;
            const subItems =
              t.subtopicItems && t.subtopicItems.length > 0
                ? t.subtopicItems
                : (t.subtopics ?? []).map((title) => ({ id: makeId('subtopic'), title }));
            const flat =
              t.subtopics && t.subtopics.length > 0 ? t.subtopics : subItems.map((i) => i.title);
            const needsReview = Boolean(t.reviewRequired ?? t.flaggedForReview);
            return {
              id: t.id ?? makeId('topic'),
              title: t.title.trim(),
              originalDescription: (t.originalDescription ?? '').trim(),
              status: matched ?? t.status ?? 'not_started',
              subtopics: flat,
              subtopicItems: subItems,
              ...(t.sourcePage ? { sourcePage: t.sourcePage } : {}),
              order: t.order ?? tIdx,
              flaggedForReview: needsReview,
              reviewRequired: needsReview,
            };
          }),
        }));

        if (existing && item.resolution === 'replace') {
          const updated = hydrateSubject({
            ...existing,
            name: item.name.trim(),
            code: (item.code ?? '').trim(),
            semester: (item.semester ?? '').trim(),
            university: (item.university ?? existing.university ?? '').trim(),
            degree: (item.degree ?? existing.degree ?? '').trim(),
            courseCategory: (item.courseCategory ?? existing.courseCategory ?? '').trim(),
            ltp: (item.ltp ?? existing.ltp ?? '').trim(),
            credits: typeof item.credits === 'number' ? item.credits : existing.credits,
            totalHours: typeof item.totalHours === 'number' ? item.totalHours : existing.totalHours,
            color: item.color ?? existing.color,
            description: (item.description ?? existing.description).trim(),
            units,
            updatedAt: now,
          });
          current = current.map((s) => (s.id === existing.id ? updated : s));
          results.push({
            clientId: item.clientId,
            name: updated.name,
            code: updated.code,
            status: 'replaced',
            subject: updated,
            preservedCompletedTopics: preservedCompleted,
          });
          summary.replaced += 1;
        } else {
          const created = hydrateSubject({
            id: makeId('subj'),
            name: item.name.trim(),
            code: (item.code ?? '').trim(),
            semester: (item.semester ?? '').trim(),
            university: (item.university ?? '').trim(),
            degree: (item.degree ?? '').trim(),
            courseCategory: (item.courseCategory ?? '').trim(),
            ltp: (item.ltp ?? '').trim(),
            ...(typeof item.credits === 'number' ? { credits: item.credits } : {}),
            ...(typeof item.totalHours === 'number' ? { totalHours: item.totalHours } : {}),
            color: item.color ?? '#6C5CE7',
            description: (item.description ?? '').trim(),
            units,
            totalTopics: 0,
            completedTopics: 0,
            progressPercent: 0,
            createdAt: now,
            updatedAt: now,
          });
          current = [created, ...current];
          results.push({
            clientId: item.clientId,
            name: created.name,
            code: created.code,
            status: 'created',
            subject: created,
          });
          summary.created += 1;
        }
      }

      saveGuestSubjects(current);
      setSubjects(current);
      return { results, summary };
    },
    [isDatabaseBacked],
  );

  const updateSubject = useCallback(
    async (id: string, payload: UpdateSubjectPayload): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.update(id, payload);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === id
              ? {
                  ...s,
                  name: payload.name ?? s.name,
                  code: payload.code ?? s.code,
                  semester: payload.semester ?? s.semester,
                  color: payload.color ?? s.color,
                  description: payload.description ?? s.description,
                }
              : s,
          ),
        id,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const deleteSubject = useCallback(
    async (id: string): Promise<void> => {
      if (isDatabaseBacked) {
        await subjectService.remove(id);
        setSubjects((prev) => prev.filter((s) => s.id !== id));
        return;
      }
      setSubjects((prev) => {
        const next = prev.filter((s) => s.id !== id);
        saveGuestSubjects(next);
        return next;
      });
    },
    [isDatabaseBacked],
  );

  const addUnit = useCallback(
    async (subjectId: string, payload: { number?: string; title: string }): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.addUnit(subjectId, payload);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: [
                    ...s.units,
                    {
                      id: makeId('unit'),
                      number: payload.number?.trim() || String(s.units.length + 1),
                      title: payload.title.trim(),
                      order: s.units.length,
                      topics: [],
                      flaggedForReview: false,
                    },
                  ],
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const updateUnit = useCallback(
    async (
      subjectId: string,
      unitId: string,
      payload: { number?: string; title?: string; flaggedForReview?: boolean },
    ): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.updateUnit(subjectId, unitId, payload);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: s.units.map((u) =>
                    u.id === unitId
                      ? {
                          ...u,
                          number: payload.number ?? u.number,
                          title: payload.title ?? u.title,
                          flaggedForReview: payload.flaggedForReview ?? u.flaggedForReview,
                        }
                      : u,
                  ),
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const deleteUnit = useCallback(
    async (subjectId: string, unitId: string): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.deleteUnit(subjectId, unitId);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: s.units
                    .filter((u) => u.id !== unitId)
                    .map((u, idx) => ({ ...u, order: idx })),
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const addTopic = useCallback(
    async (
      subjectId: string,
      unitId: string,
      payload: { title: string; status?: TopicStatus; subtopics?: string[] },
    ): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.addTopic(subjectId, unitId, payload);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: s.units.map((u) =>
                    u.id === unitId
                      ? {
                          ...u,
                          topics: [
                            ...u.topics,
                            {
                              id: makeId('topic'),
                              title: payload.title.trim(),
                              status: payload.status ?? 'not_started',
                              subtopics: payload.subtopics ?? [],
                              order: u.topics.length,
                              flaggedForReview: false,
                            },
                          ],
                        }
                      : u,
                  ),
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const updateTopic = useCallback(
    async (
      subjectId: string,
      unitId: string,
      topicId: string,
      payload: { title?: string; status?: TopicStatus; subtopics?: string[]; flaggedForReview?: boolean },
    ): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.updateTopic(subjectId, unitId, topicId, payload);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: s.units.map((u) =>
                    u.id === unitId
                      ? {
                          ...u,
                          topics: u.topics.map((t) =>
                            t.id === topicId
                              ? {
                                  ...t,
                                  title: payload.title ?? t.title,
                                  status: payload.status ?? t.status,
                                  subtopics: payload.subtopics ?? t.subtopics,
                                  flaggedForReview: payload.flaggedForReview ?? t.flaggedForReview,
                                }
                              : t,
                          ),
                        }
                      : u,
                  ),
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const deleteTopic = useCallback(
    async (subjectId: string, unitId: string, topicId: string): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.deleteTopic(subjectId, unitId, topicId);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: s.units.map((u) =>
                    u.id === unitId
                      ? {
                          ...u,
                          topics: u.topics
                            .filter((t) => t.id !== topicId)
                            .map((t, idx) => ({ ...t, order: idx })),
                        }
                      : u,
                  ),
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const reorderTopics = useCallback(
    async (subjectId: string, unitId: string, topicIds: string[]): Promise<AcademicSubject> => {
      if (isDatabaseBacked) {
        const updated = await subjectService.reorderTopics(subjectId, unitId, topicIds);
        replaceSubject(updated);
        return updated;
      }
      return mutateGuest(
        (prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  units: s.units.map((u) => {
                    if (u.id !== unitId) return u;
                    const map = new Map(u.topics.map((t) => [t.id, t]));
                    const nextTopics: SyllabusTopic[] = [];
                    const seen = new Set<string>();
                    for (const id of topicIds) {
                      const found = map.get(id);
                      if (found && !seen.has(id)) {
                        nextTopics.push(found);
                        seen.add(id);
                      }
                    }
                    for (const topic of u.topics) {
                      if (!seen.has(topic.id)) nextTopics.push(topic);
                    }
                    return {
                      ...u,
                      topics: nextTopics.map((t, idx) => ({ ...t, order: idx })),
                    };
                  }),
                }
              : s,
          ),
        subjectId,
      );
    },
    [isDatabaseBacked, mutateGuest, replaceSubject],
  );

  const value = useMemo(
    () => ({
      subjects,
      loading,
      error,
      isDatabaseBacked,
      refreshSubjects,
      createSubject,
      bulkImportSubjects,
      updateSubject,
      deleteSubject,
      addUnit,
      updateUnit,
      deleteUnit,
      addTopic,
      updateTopic,
      deleteTopic,
      reorderTopics,
    }),
    [
      subjects,
      loading,
      error,
      isDatabaseBacked,
      refreshSubjects,
      createSubject,
      bulkImportSubjects,
      updateSubject,
      deleteSubject,
      addUnit,
      updateUnit,
      deleteUnit,
      addTopic,
      updateTopic,
      deleteTopic,
      reorderTopics,
    ],
  );

  return <SubjectsContext.Provider value={value}>{children}</SubjectsContext.Provider>;
}

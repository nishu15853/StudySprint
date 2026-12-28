import { apiRequest } from '@/services/api';
import type {
  AnalyticsSummary,
  ExamType,
  Examination,
  FocusSession,
  PersonalNote,
  PersonalTask,
  PersonalTaskPriority,
  PersonalTaskStatus,
} from '@/types/productivity';

export const productivityService = {
  // Personal Tasks
  async listTasks(params: {
    view?: string;
    subjectId?: string;
    priority?: string;
    status?: string;
    search?: string;
    sort?: string;
  } = {}): Promise<PersonalTask[]> {
    const q = new URLSearchParams();
    if (params.view) q.set('view', params.view);
    if (params.subjectId) q.set('subjectId', params.subjectId);
    if (params.priority) q.set('priority', params.priority);
    if (params.status) q.set('status', params.status);
    if (params.search?.trim()) q.set('search', params.search.trim());
    if (params.sort) q.set('sort', params.sort);
    const qs = q.toString();
    const data = await apiRequest<{ tasks: PersonalTask[] }>(`/api/tasks${qs ? `?${qs}` : ''}`);
    return data.tasks;
  },

  async createTask(payload: {
    title: string;
    description?: string;
    subjectId?: string | null;
    topicId?: string | null;
    priority?: PersonalTaskPriority;
    dueDate?: string | null;
    status?: PersonalTaskStatus;
  }): Promise<PersonalTask> {
    const data = await apiRequest<{ task: PersonalTask }>('/api/tasks', {
      method: 'POST',
      body: payload,
    });
    return data.task;
  },

  async updateTask(
    id: string,
    payload: {
      title?: string;
      description?: string;
      subjectId?: string | null;
      topicId?: string | null;
      priority?: PersonalTaskPriority;
      dueDate?: string | null;
      status?: PersonalTaskStatus;
    },
  ): Promise<PersonalTask> {
    const data = await apiRequest<{ task: PersonalTask }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
    return data.task;
  },

  async deleteTask(id: string): Promise<void> {
    await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  // Examinations
  async listExams(): Promise<Examination[]> {
    const data = await apiRequest<{ examinations: Examination[] }>('/api/exams');
    return data.examinations;
  },

  async createExam(payload: {
    name: string;
    subjectId?: string | null;
    type: ExamType;
    date: string;
    startTime?: string;
    durationMinutes?: number;
    venue?: string;
    maxMarks?: number | null;
    instructions?: string;
    unitIds?: string[];
  }): Promise<Examination> {
    const data = await apiRequest<{ examination: Examination }>('/api/exams', {
      method: 'POST',
      body: payload,
    });
    return data.examination;
  },

  async updateExam(
    id: string,
    payload: {
      name?: string;
      subjectId?: string | null;
      type?: ExamType;
      date?: string;
      startTime?: string;
      durationMinutes?: number;
      venue?: string;
      maxMarks?: number | null;
      instructions?: string;
      unitIds?: string[];
    },
  ): Promise<Examination> {
    const data = await apiRequest<{ examination: Examination }>(
      `/api/exams/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: payload },
    );
    return data.examination;
  },

  async deleteExam(id: string): Promise<void> {
    await apiRequest(`/api/exams/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  // Notes
  async listNotes(params: { search?: string; subjectId?: string; tag?: string } = {}): Promise<PersonalNote[]> {
    const q = new URLSearchParams();
    if (params.search?.trim()) q.set('search', params.search.trim());
    if (params.subjectId) q.set('subjectId', params.subjectId);
    if (params.tag) q.set('tag', params.tag);
    const qs = q.toString();
    const data = await apiRequest<{ notes: PersonalNote[] }>(`/api/notes${qs ? `?${qs}` : ''}`);
    return data.notes;
  },

  async createNote(payload: {
    title: string;
    content: string;
    subjectId?: string | null;
    unitId?: string | null;
    topicId?: string | null;
    tags?: string[];
    pinned?: boolean;
  }): Promise<PersonalNote> {
    const data = await apiRequest<{ note: PersonalNote }>('/api/notes', {
      method: 'POST',
      body: payload,
    });
    return data.note;
  },

  async updateNote(
    id: string,
    payload: {
      title?: string;
      content?: string;
      subjectId?: string | null;
      unitId?: string | null;
      topicId?: string | null;
      tags?: string[];
      pinned?: boolean;
    },
  ): Promise<PersonalNote> {
    const data = await apiRequest<{ note: PersonalNote }>(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
    return data.note;
  },

  async deleteNote(id: string): Promise<void> {
    await apiRequest(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  // Focus Sessions
  async listFocusSessions(): Promise<FocusSession[]> {
    const data = await apiRequest<{ sessions: FocusSession[] }>('/api/focus/sessions');
    return data.sessions;
  },

  async recordFocusSession(payload: {
    clientSessionId: string;
    subjectId?: string | null;
    taskId?: string | null;
    startedAt: string;
    endedAt: string;
    focusedSeconds: number;
    plannedSeconds: number;
  }): Promise<{ session: FocusSession; duplicate: boolean }> {
    return apiRequest('/api/focus/sessions', { method: 'POST', body: payload });
  },

  // Analytics
  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    return apiRequest<AnalyticsSummary>('/api/analytics/summary');
  },
};


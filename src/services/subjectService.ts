import { apiRequest } from '@/services/api';
import type {
  AcademicSubject,
  BulkImportResponse,
  BulkImportSubjectItem,
  CreateSubjectPayload,
  TopicStatus,
  UpdateSubjectPayload,
} from '@/types/subject';

export const subjectService = {
  async list(params: { search?: string; semester?: string } = {}): Promise<AcademicSubject[]> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.semester?.trim()) query.set('semester', params.semester.trim());
    const qs = query.toString();
    const data = await apiRequest<{ subjects: AcademicSubject[] }>(
      `/api/subjects${qs ? `?${qs}` : ''}`,
    );
    return data.subjects;
  },

  async getById(id: string): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(`/api/subjects/${encodeURIComponent(id)}`);
    return data.subject;
  },

  async create(payload: CreateSubjectPayload): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>('/api/subjects', {
      method: 'POST',
      body: payload,
    });
    return data.subject;
  },

  async bulkImport(subjects: BulkImportSubjectItem[]): Promise<BulkImportResponse> {
    return apiRequest<BulkImportResponse>('/api/subjects/import', {
      method: 'POST',
      body: { subjects },
    });
  },

  async update(id: string, payload: UpdateSubjectPayload): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: payload },
    );
    return data.subject;
  },

  async remove(id: string): Promise<void> {
    await apiRequest<{ message: string }>(`/api/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async addUnit(subjectId: string, payload: { number?: string; title: string }): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units`,
      { method: 'POST', body: payload },
    );
    return data.subject;
  },

  async updateUnit(
    subjectId: string,
    unitId: string,
    payload: { number?: string; title?: string; flaggedForReview?: boolean },
  ): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units/${encodeURIComponent(unitId)}`,
      { method: 'PATCH', body: payload },
    );
    return data.subject;
  },

  async deleteUnit(subjectId: string, unitId: string): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units/${encodeURIComponent(unitId)}`,
      { method: 'DELETE' },
    );
    return data.subject;
  },

  async addTopic(
    subjectId: string,
    unitId: string,
    payload: { title: string; status?: TopicStatus; subtopics?: string[] },
  ): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units/${encodeURIComponent(unitId)}/topics`,
      { method: 'POST', body: payload },
    );
    return data.subject;
  },

  async updateTopic(
    subjectId: string,
    unitId: string,
    topicId: string,
    payload: {
      title?: string;
      originalDescription?: string;
      status?: TopicStatus;
      subtopics?: string[];
      flaggedForReview?: boolean;
      reviewRequired?: boolean;
    },
  ): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units/${encodeURIComponent(unitId)}/topics/${encodeURIComponent(topicId)}`,
      { method: 'PATCH', body: payload },
    );
    return data.subject;
  },

  async deleteTopic(subjectId: string, unitId: string, topicId: string): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units/${encodeURIComponent(unitId)}/topics/${encodeURIComponent(topicId)}`,
      { method: 'DELETE' },
    );
    return data.subject;
  },

  async reorderTopics(
    subjectId: string,
    unitId: string,
    topicIds: string[],
  ): Promise<AcademicSubject> {
    const data = await apiRequest<{ subject: AcademicSubject }>(
      `/api/subjects/${encodeURIComponent(subjectId)}/units/${encodeURIComponent(unitId)}/reorder-topics`,
      { method: 'PATCH', body: { topicIds } },
    );
    return data.subject;
  },
};

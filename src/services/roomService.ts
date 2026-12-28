import { apiRequest } from '@/services/api';
import type {
  CollaborativeDashboard,
  ResourceCategory,
  RoomActivity,
  RoomDetail,
  RoomMember,
  RoomSummary,
  SharedResource,
  SharedSyllabusView,
  SharedTask,
  SharedTaskPriority,
  SharedTaskStatus,
} from '@/types/room';
import type { TopicStatus } from '@/types/subject';

export const roomService = {
  async getDashboardSummary(): Promise<CollaborativeDashboard> {
    return apiRequest<CollaborativeDashboard>('/api/rooms/summary/dashboard');
  },

  async listRooms(search?: string): Promise<RoomSummary[]> {
    const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const data = await apiRequest<{ rooms: RoomSummary[] }>(`/api/rooms${qs}`);
    return data.rooms;
  },

  async createRoom(payload: {
    name: string;
    description?: string;
    university?: string;
    course?: string;
    semester?: string;
    subject?: string;
    color?: string;
  }): Promise<RoomDetail> {
    const data = await apiRequest<{ room: RoomDetail }>('/api/rooms', {
      method: 'POST',
      body: payload,
    });
    return data.room;
  },

  async getRoom(roomId: string): Promise<RoomDetail> {
    const data = await apiRequest<{ room: RoomDetail }>(`/api/rooms/${encodeURIComponent(roomId)}`);
    return data.room;
  },

  async updateRoom(
    roomId: string,
    payload: {
      name?: string;
      description?: string;
      university?: string;
      course?: string;
      semester?: string;
      subject?: string;
      color?: string;
    },
  ): Promise<RoomDetail> {
    const data = await apiRequest<{ room: RoomDetail }>(`/api/rooms/${encodeURIComponent(roomId)}`, {
      method: 'PATCH',
      body: payload,
    });
    return data.room;
  },

  async deleteRoom(roomId: string): Promise<void> {
    await apiRequest(`/api/rooms/${encodeURIComponent(roomId)}`, { method: 'DELETE' });
  },

  async joinRoom(inviteCode: string): Promise<RoomSummary> {
    const data = await apiRequest<{ room: RoomSummary }>('/api/rooms/join', {
      method: 'POST',
      body: { inviteCode },
    });
    return data.room;
  },

  async leaveRoom(roomId: string): Promise<void> {
    await apiRequest(`/api/rooms/${encodeURIComponent(roomId)}/leave`, { method: 'POST' });
  },

  async regenerateCode(
    roomId: string,
  ): Promise<{ inviteCode: string; inviteCodeExpiresAt: string }> {
    return apiRequest(`/api/rooms/${encodeURIComponent(roomId)}/regenerate-code`, {
      method: 'POST',
    });
  },

  async listMembers(roomId: string): Promise<RoomMember[]> {
    const data = await apiRequest<{ members: RoomMember[] }>(
      `/api/rooms/${encodeURIComponent(roomId)}/members`,
    );
    return data.members;
  },

  async removeMember(roomId: string, memberId: string): Promise<void> {
    await apiRequest(
      `/api/rooms/${encodeURIComponent(roomId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' },
    );
  },

  // Shared syllabus
  async getSyllabus(roomId: string): Promise<SharedSyllabusView | null> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView | null }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus`,
    );
    return data.syllabus;
  },

  async shareSyllabus(roomId: string, subjectId: string): Promise<SharedSyllabusView> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus/share`,
      { method: 'POST', body: { subjectId } },
    );
    return data.syllabus;
  },

  async addSharedUnit(
    roomId: string,
    payload: { number?: string; title: string },
  ): Promise<SharedSyllabusView> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus/units`,
      { method: 'POST', body: payload },
    );
    return data.syllabus;
  },

  async deleteSharedUnit(roomId: string, unitId: string): Promise<SharedSyllabusView> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus/units/${encodeURIComponent(unitId)}`,
      { method: 'DELETE' },
    );
    return data.syllabus;
  },

  async addSharedTopic(
    roomId: string,
    unitId: string,
    payload: { title: string },
  ): Promise<SharedSyllabusView> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus/units/${encodeURIComponent(unitId)}/topics`,
      { method: 'POST', body: payload },
    );
    return data.syllabus;
  },

  async deleteSharedTopic(
    roomId: string,
    unitId: string,
    topicId: string,
  ): Promise<SharedSyllabusView> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus/units/${encodeURIComponent(unitId)}/topics/${encodeURIComponent(topicId)}`,
      { method: 'DELETE' },
    );
    return data.syllabus;
  },

  async updateMyTopicProgress(
    roomId: string,
    topicId: string,
    status: TopicStatus,
  ): Promise<SharedSyllabusView> {
    const data = await apiRequest<{ syllabus: SharedSyllabusView }>(
      `/api/rooms/${encodeURIComponent(roomId)}/syllabus/topics/${encodeURIComponent(topicId)}/progress`,
      { method: 'PATCH', body: { status } },
    );
    return data.syllabus;
  },

  // Tasks
  async listTasks(
    roomId: string,
    filters: { scope?: string; status?: string; priority?: string; search?: string; sort?: string } = {},
  ): Promise<SharedTask[]> {
    const q = new URLSearchParams();
    if (filters.scope) q.set('scope', filters.scope);
    if (filters.status) q.set('status', filters.status);
    if (filters.priority) q.set('priority', filters.priority);
    if (filters.search?.trim()) q.set('search', filters.search.trim());
    if (filters.sort) q.set('sort', filters.sort);
    const qs = q.toString();
    const data = await apiRequest<{ tasks: SharedTask[] }>(
      `/api/rooms/${encodeURIComponent(roomId)}/tasks${qs ? `?${qs}` : ''}`,
    );
    return data.tasks;
  },

  async createTask(
    roomId: string,
    payload: {
      title: string;
      description?: string;
      assignedTo?: string | null;
      relatedSubject?: string;
      relatedTopic?: string;
      priority?: SharedTaskPriority;
      dueDate?: string | null;
      status?: SharedTaskStatus;
    },
  ): Promise<SharedTask> {
    const data = await apiRequest<{ task: SharedTask }>(
      `/api/rooms/${encodeURIComponent(roomId)}/tasks`,
      { method: 'POST', body: payload },
    );
    return data.task;
  },

  async updateTask(
    roomId: string,
    taskId: string,
    payload: {
      title?: string;
      description?: string;
      assignedTo?: string | null;
      relatedSubject?: string;
      relatedTopic?: string;
      priority?: SharedTaskPriority;
      dueDate?: string | null;
      status?: SharedTaskStatus;
    },
  ): Promise<SharedTask> {
    const data = await apiRequest<{ task: SharedTask }>(
      `/api/rooms/${encodeURIComponent(roomId)}/tasks/${encodeURIComponent(taskId)}`,
      { method: 'PATCH', body: payload },
    );
    return data.task;
  },

  async deleteTask(roomId: string, taskId: string): Promise<void> {
    await apiRequest(
      `/api/rooms/${encodeURIComponent(roomId)}/tasks/${encodeURIComponent(taskId)}`,
      { method: 'DELETE' },
    );
  },

  // Resources
  async listResources(
    roomId: string,
    filters: { search?: string; category?: string } = {},
  ): Promise<SharedResource[]> {
    const q = new URLSearchParams();
    if (filters.search?.trim()) q.set('search', filters.search.trim());
    if (filters.category && filters.category !== 'all') q.set('category', filters.category);
    const qs = q.toString();
    const data = await apiRequest<{ resources: SharedResource[] }>(
      `/api/rooms/${encodeURIComponent(roomId)}/resources${qs ? `?${qs}` : ''}`,
    );
    return data.resources;
  },

  async createResource(
    roomId: string,
    payload: {
      title: string;
      description?: string;
      url: string;
      category: ResourceCategory;
      subject?: string;
    },
  ): Promise<SharedResource> {
    const data = await apiRequest<{ resource: SharedResource }>(
      `/api/rooms/${encodeURIComponent(roomId)}/resources`,
      { method: 'POST', body: payload },
    );
    return data.resource;
  },

  async deleteResource(roomId: string, resourceId: string): Promise<void> {
    await apiRequest(
      `/api/rooms/${encodeURIComponent(roomId)}/resources/${encodeURIComponent(resourceId)}`,
      { method: 'DELETE' },
    );
  },

  // Activity
  async listActivity(roomId: string): Promise<RoomActivity[]> {
    const data = await apiRequest<{ activity: RoomActivity[] }>(
      `/api/rooms/${encodeURIComponent(roomId)}/activity`,
    );
    return data.activity;
  },
};

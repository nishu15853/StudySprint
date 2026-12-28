import type { TopicStatus } from '@/types/subject';

export type RoomRole = 'OWNER' | 'MEMBER';
export type SharedTaskPriority = 'low' | 'medium' | 'high';
export type SharedTaskStatus = 'todo' | 'in_progress' | 'completed';
export type ResourceCategory =
  | 'youtube'
  | 'pdf'
  | 'website'
  | 'documentation'
  | 'notes'
  | 'pyq'
  | 'other';

export interface RoomMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: RoomRole;
  joinedAt: string;
}

export interface RoomSummary {
  id: string;
  name: string;
  description: string;
  university: string;
  course: string;
  semester: string;
  subject: string;
  color: string;
  ownerId: string;
  userRole: RoomRole;
  memberCount: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}

export interface SharedTask {
  id: string;
  roomId: string;
  roomName?: string;
  title: string;
  description: string;
  createdBy: { id: string; name: string };
  assignedTo: { id: string; name: string } | null;
  relatedSubject: string;
  relatedTopic: string;
  priority: SharedTaskPriority;
  dueDate: string | null;
  status: SharedTaskStatus;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SharedResource {
  id: string;
  roomId: string;
  title: string;
  description: string;
  url: string;
  category: ResourceCategory;
  subject: string;
  addedBy: { id: string; name: string };
  createdAt: string;
}

export interface RoomActivity {
  id: string;
  roomId: string;
  roomName?: string;
  actorName: string;
  action: string;
  message: string;
  createdAt: string;
}

export interface RoomDetail extends RoomSummary {
  inviteCode?: string;
  inviteCodeExpiresAt?: string;
  membersPreview: Array<{ userId: string; name: string; role: RoomRole }>;
  upcomingDeadlines: SharedTask[];
  recentActivity: RoomActivity[];
}

export interface SharedTopicView {
  id: string;
  title: string;
  subtopics: string[];
  order: number;
  myStatus: TopicStatus;
  groupCompletedCount: number;
  groupMemberCount: number;
  groupPercent: number;
}

export interface SharedUnitView {
  id: string;
  number: string;
  title: string;
  order: number;
  topics: SharedTopicView[];
}

export interface SharedSyllabusView {
  roomId: string;
  title: string;
  code: string;
  description: string;
  sourceSubjectName: string;
  units: SharedUnitView[];
  totalTopics: number;
  myCompletedTopics: number;
  myProgressPercent: number;
  groupProgressPercent: number;
  memberCount: number;
  updatedAt: string;
}

export interface CollaborativeDashboard {
  rooms: RoomSummary[];
  assignedTasks: SharedTask[];
  upcomingDeadlines: SharedTask[];
  recentActivity: RoomActivity[];
}

export const RESOURCE_CATEGORIES: Array<{ value: ResourceCategory; label: string }> = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'pdf', label: 'PDF link' },
  { value: 'website', label: 'Website' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'notes', label: 'Notes link' },
  { value: 'pyq', label: 'Previous-year questions' },
  { value: 'other', label: 'Other' },
];

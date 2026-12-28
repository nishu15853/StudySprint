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
export type TopicStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision';

export interface MemberDTO {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: RoomRole;
  joinedAt: string;
}

export interface RoomSummaryDTO {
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

export interface RoomDetailDTO extends RoomSummaryDTO {
  inviteCode?: string; // Only ever returned to the OWNER
  inviteCodeExpiresAt?: string;
  membersPreview: Array<{ userId: string; name: string; role: RoomRole }>;
  upcomingDeadlines: SharedTaskDTO[];
  recentActivity: RoomActivityDTO[];
}

export interface SharedTaskDTO {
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

export interface SharedResourceDTO {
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

export interface RoomActivityDTO {
  id: string;
  roomId: string;
  roomName?: string;
  actorName: string;
  action: string;
  message: string;
  createdAt: string;
}

export interface SharedTopicViewDTO {
  id: string;
  title: string;
  subtopics: string[];
  order: number;
  myStatus: TopicStatus;
  groupCompletedCount: number;
  groupMemberCount: number;
  groupPercent: number;
}

export interface SharedUnitViewDTO {
  id: string;
  number: string;
  title: string;
  order: number;
  topics: SharedTopicViewDTO[];
}

export interface SharedSyllabusViewDTO {
  roomId: string;
  title: string;
  code: string;
  description: string;
  sourceSubjectName: string;
  units: SharedUnitViewDTO[];
  totalTopics: number;
  myCompletedTopics: number;
  myProgressPercent: number;
  groupProgressPercent: number;
  memberCount: number;
  updatedAt: string;
}

export interface CollaborativeDashboardDTO {
  rooms: RoomSummaryDTO[];
  assignedTasks: SharedTaskDTO[];
  upcomingDeadlines: SharedTaskDTO[];
  recentActivity: RoomActivityDTO[];
}

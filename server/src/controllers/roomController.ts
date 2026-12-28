import type { NextFunction, Request, Response } from 'express';
import {
  addSharedTopic,
  addSharedUnit,
  createRoom,
  createRoomResource,
  createRoomTask,
  deleteRoom,
  deleteRoomResource,
  deleteRoomTask,
  deleteSharedTopic,
  deleteSharedUnit,
  getCollaborativeDashboard,
  getRoomDetails,
  getSharedSyllabus,
  joinRoomByCode,
  leaveRoom,
  listMembers,
  listRoomActivity,
  listRoomResources,
  listRoomsForUser,
  listRoomTasks,
  regenerateInviteCode,
  removeMember,
  shareSubjectCopy,
  updateMemberTopicProgress,
  updateRoom,
  updateRoomTask,
  updateSharedTopic,
  updateSharedUnit,
} from '../services/roomService.js';
import { AppError } from '../utils/errors.js';
import type {
  CreateResourceInput,
  CreateRoomInput,
  CreateSharedTaskInput,
  JoinRoomInput,
  MemberProgressUpdateInput,
  SharedTopicCreateInput,
  SharedTopicUpdateInput,
  SharedUnitCreateInput,
  SharedUnitUpdateInput,
  ShareSyllabusInput,
  UpdateRoomInput,
  UpdateSharedTaskInput,
} from '../validators/roomValidator.js';

function getUserId(req: Request): string {
  const userId = req.session?.userId;
  if (!userId) {
    throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
  }
  return userId;
}

export async function handleDashboardSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await getCollaborativeDashboard(getUserId(req));
    res.status(200).json(summary);
  } catch (err) {
    next(err);
  }
}

export async function handleListRooms(req: Request, res: Response, next: NextFunction) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const rooms = await listRoomsForUser(getUserId(req), search);
    res.status(200).json({ rooms });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const room = await createRoom(getUserId(req), req.body as CreateRoomInput);
    res.status(201).json({ room });
  } catch (err) {
    next(err);
  }
}

export async function handleGetRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const room = await getRoomDetails(req.params.roomId, getUserId(req));
    res.status(200).json({ room });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const room = await updateRoom(req.params.roomId, getUserId(req), req.body as UpdateRoomInput);
    res.status(200).json({ room });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteRoom(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteRoom(req.params.roomId, getUserId(req));
    res.status(200).json({ message: 'Study room deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleJoinRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const room = await joinRoomByCode(getUserId(req), (req.body as JoinRoomInput).inviteCode);
    res.status(200).json({ room });
  } catch (err) {
    next(err);
  }
}

export async function handleLeaveRoom(req: Request, res: Response, next: NextFunction) {
  try {
    await leaveRoom(req.params.roomId, getUserId(req));
    res.status(200).json({ message: 'Left study room successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleRegenerateCode(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await regenerateInviteCode(req.params.roomId, getUserId(req));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleListMembers(req: Request, res: Response, next: NextFunction) {
  try {
    const members = await listMembers(req.params.roomId, getUserId(req));
    res.status(200).json({ members });
  } catch (err) {
    next(err);
  }
}

export async function handleRemoveMember(req: Request, res: Response, next: NextFunction) {
  try {
    await removeMember(req.params.roomId, getUserId(req), req.params.memberId);
    res.status(200).json({ message: 'Member removed successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleGetSharedSyllabus(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await getSharedSyllabus(req.params.roomId, getUserId(req));
    res.status(200).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleShareSyllabus(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await shareSubjectCopy(
      req.params.roomId,
      getUserId(req),
      (req.body as ShareSyllabusInput).subjectId,
    );
    res.status(201).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleAddSharedUnit(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await addSharedUnit(
      req.params.roomId,
      getUserId(req),
      req.body as SharedUnitCreateInput,
    );
    res.status(201).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateSharedUnit(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await updateSharedUnit(
      req.params.roomId,
      getUserId(req),
      req.params.unitId,
      req.body as SharedUnitUpdateInput,
    );
    res.status(200).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteSharedUnit(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await deleteSharedUnit(req.params.roomId, getUserId(req), req.params.unitId);
    res.status(200).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleAddSharedTopic(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await addSharedTopic(
      req.params.roomId,
      getUserId(req),
      req.params.unitId,
      req.body as SharedTopicCreateInput,
    );
    res.status(201).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateSharedTopic(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await updateSharedTopic(
      req.params.roomId,
      getUserId(req),
      req.params.unitId,
      req.params.topicId,
      req.body as SharedTopicUpdateInput,
    );
    res.status(200).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteSharedTopic(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await deleteSharedTopic(
      req.params.roomId,
      getUserId(req),
      req.params.unitId,
      req.params.topicId,
    );
    res.status(200).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateTopicProgress(req: Request, res: Response, next: NextFunction) {
  try {
    const syllabus = await updateMemberTopicProgress(
      req.params.roomId,
      getUserId(req),
      req.params.topicId,
      req.body as MemberProgressUpdateInput,
    );
    res.status(200).json({ syllabus });
  } catch (err) {
    next(err);
  }
}

export async function handleListTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const tasks = await listRoomTasks(req.params.roomId, getUserId(req), {
      scope: typeof req.query.scope === 'string' ? req.query.scope : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      priority: typeof req.query.priority === 'string' ? req.query.priority : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
    });
    res.status(200).json({ tasks });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await createRoomTask(
      req.params.roomId,
      getUserId(req),
      req.body as CreateSharedTaskInput,
    );
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await updateRoomTask(
      req.params.roomId,
      getUserId(req),
      req.params.taskId,
      req.body as UpdateSharedTaskInput,
    );
    res.status(200).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteTask(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteRoomTask(req.params.roomId, getUserId(req), req.params.taskId);
    res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleListResources(req: Request, res: Response, next: NextFunction) {
  try {
    const resources = await listRoomResources(req.params.roomId, getUserId(req), {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
    });
    res.status(200).json({ resources });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateResource(req: Request, res: Response, next: NextFunction) {
  try {
    const resource = await createRoomResource(
      req.params.roomId,
      getUserId(req),
      req.body as CreateResourceInput,
    );
    res.status(201).json({ resource });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteResource(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteRoomResource(req.params.roomId, getUserId(req), req.params.resourceId);
    res.status(200).json({ message: 'Resource deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleListActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const activity = await listRoomActivity(req.params.roomId, getUserId(req));
    res.status(200).json({ activity });
  } catch (err) {
    next(err);
  }
}

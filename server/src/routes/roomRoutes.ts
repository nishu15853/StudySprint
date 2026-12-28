import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  handleAddSharedTopic,
  handleAddSharedUnit,
  handleCreateResource,
  handleCreateRoom,
  handleCreateTask,
  handleDashboardSummary,
  handleDeleteResource,
  handleDeleteRoom,
  handleDeleteSharedTopic,
  handleDeleteSharedUnit,
  handleDeleteTask,
  handleGetRoom,
  handleGetSharedSyllabus,
  handleJoinRoom,
  handleLeaveRoom,
  handleListActivity,
  handleListMembers,
  handleListResources,
  handleListRooms,
  handleListTasks,
  handleRegenerateCode,
  handleRemoveMember,
  handleShareSyllabus,
  handleUpdateRoom,
  handleUpdateSharedTopic,
  handleUpdateSharedUnit,
  handleUpdateTask,
  handleUpdateTopicProgress,
} from '../controllers/roomController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  createResourceSchema,
  createRoomSchema,
  createSharedTaskSchema,
  joinRoomSchema,
  memberProgressUpdateSchema,
  sharedTopicCreateSchema,
  sharedTopicUpdateSchema,
  sharedUnitCreateSchema,
  sharedUnitUpdateSchema,
  shareSyllabusSchema,
  updateRoomSchema,
  updateSharedTaskSchema,
} from '../validators/roomValidator.js';

export function createRoomRouter(options: { enableRateLimit?: boolean } = {}): Router {
  const router = Router();
  const useRateLimit = options.enableRateLimit ?? true;

  const joinLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many room join attempts. Please wait a few minutes and try again.',
      },
    },
  });

  router.use(requireAuth);

  // Dashboard summary & join (declared before /:roomId)
  router.get('/summary/dashboard', handleDashboardSummary);
  router.post(
    '/join',
    ...(useRateLimit ? [joinLimiter] : []),
    validateBody(joinRoomSchema),
    handleJoinRoom,
  );

  // Rooms CRUD
  router.get('/', handleListRooms);
  router.post('/', validateBody(createRoomSchema), handleCreateRoom);
  router.get('/:roomId', handleGetRoom);
  router.patch('/:roomId', validateBody(updateRoomSchema), handleUpdateRoom);
  router.delete('/:roomId', handleDeleteRoom);

  // Membership & invite code
  router.post('/:roomId/leave', handleLeaveRoom);
  router.post('/:roomId/regenerate-code', handleRegenerateCode);
  router.get('/:roomId/members', handleListMembers);
  router.delete('/:roomId/members/:memberId', handleRemoveMember);

  // Shared syllabus & member progress
  router.get('/:roomId/syllabus', handleGetSharedSyllabus);
  router.post('/:roomId/syllabus/share', validateBody(shareSyllabusSchema), handleShareSyllabus);
  router.post('/:roomId/syllabus/units', validateBody(sharedUnitCreateSchema), handleAddSharedUnit);
  router.patch(
    '/:roomId/syllabus/units/:unitId',
    validateBody(sharedUnitUpdateSchema),
    handleUpdateSharedUnit,
  );
  router.delete('/:roomId/syllabus/units/:unitId', handleDeleteSharedUnit);
  router.post(
    '/:roomId/syllabus/units/:unitId/topics',
    validateBody(sharedTopicCreateSchema),
    handleAddSharedTopic,
  );
  router.patch(
    '/:roomId/syllabus/units/:unitId/topics/:topicId',
    validateBody(sharedTopicUpdateSchema),
    handleUpdateSharedTopic,
  );
  router.delete('/:roomId/syllabus/units/:unitId/topics/:topicId', handleDeleteSharedTopic);
  router.patch(
    '/:roomId/syllabus/topics/:topicId/progress',
    validateBody(memberProgressUpdateSchema),
    handleUpdateTopicProgress,
  );

  // Collaborative tasks
  router.get('/:roomId/tasks', handleListTasks);
  router.post('/:roomId/tasks', validateBody(createSharedTaskSchema), handleCreateTask);
  router.patch('/:roomId/tasks/:taskId', validateBody(updateSharedTaskSchema), handleUpdateTask);
  router.delete('/:roomId/tasks/:taskId', handleDeleteTask);

  // Shared resources
  router.get('/:roomId/resources', handleListResources);
  router.post('/:roomId/resources', validateBody(createResourceSchema), handleCreateResource);
  router.delete('/:roomId/resources/:resourceId', handleDeleteResource);

  // Activity feed
  router.get('/:roomId/activity', handleListActivity);

  return router;
}

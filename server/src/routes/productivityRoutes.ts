import { Router } from 'express';
import {
  handleAnalyticsSummary,
  handleCreateExamination,
  handleCreateFocusSession,
  handleCreateNote,
  handleCreatePersonalTask,
  handleDeleteExamination,
  handleDeleteNote,
  handleDeletePersonalTask,
  handleListExaminations,
  handleListFocusSessions,
  handleListNotes,
  handleListPersonalTasks,
  handleUpdateExamination,
  handleUpdateNote,
  handleUpdatePersonalTask,
} from '../controllers/productivityController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  createExamSchema,
  createFocusSessionSchema,
  createNoteSchema,
  createPersonalTaskSchema,
  updateExamSchema,
  updateNoteSchema,
  updatePersonalTaskSchema,
} from '../validators/productivityValidator.js';

export function createPersonalTaskRouter(): Router {
  const router = Router();
  router.use(requireAuth);
  router.get('/', handleListPersonalTasks);
  router.post('/', validateBody(createPersonalTaskSchema), handleCreatePersonalTask);
  router.patch('/:id', validateBody(updatePersonalTaskSchema), handleUpdatePersonalTask);
  router.delete('/:id', handleDeletePersonalTask);
  return router;
}

export function createExaminationRouter(): Router {
  const router = Router();
  router.use(requireAuth);
  router.get('/', handleListExaminations);
  router.post('/', validateBody(createExamSchema), handleCreateExamination);
  router.patch('/:id', validateBody(updateExamSchema), handleUpdateExamination);
  router.delete('/:id', handleDeleteExamination);
  return router;
}

export function createNoteRouter(): Router {
  const router = Router();
  router.use(requireAuth);
  router.get('/', handleListNotes);
  router.post('/', validateBody(createNoteSchema), handleCreateNote);
  router.patch('/:id', validateBody(updateNoteSchema), handleUpdateNote);
  router.delete('/:id', handleDeleteNote);
  return router;
}

export function createFocusRouter(): Router {
  const router = Router();
  router.use(requireAuth);
  router.get('/sessions', handleListFocusSessions);
  router.post('/sessions', validateBody(createFocusSessionSchema), handleCreateFocusSession);
  return router;
}

export function createAnalyticsRouter(): Router {
  const router = Router();
  router.use(requireAuth);
  router.get('/summary', handleAnalyticsSummary);
  return router;
}


import { Router } from 'express';
import {
  handleAddTopic,
  handleAddUnit,
  handleBulkImportSubjects,
  handleCreateSubject,
  handleDeleteSubject,
  handleDeleteTopic,
  handleDeleteUnit,
  handleGetSubject,
  handleListSubjects,
  handleReorderTopics,
  handleUpdateSubject,
  handleUpdateTopic,
  handleUpdateUnit,
} from '../controllers/subjectController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  bulkImportSubjectsSchema,
  createSubjectSchema,
  createTopicSchema,
  createUnitSchema,
  reorderTopicsSchema,
  updateSubjectSchema,
  updateTopicSchema,
  updateUnitSchema,
} from '../validators/subjectValidator.js';

export function createSubjectRouter(): Router {
  const router = Router();

  router.use(requireAuth);

  // Subjects CRUD & Bulk Import
  router.get('/', handleListSubjects);
  router.post('/import', validateBody(bulkImportSubjectsSchema), handleBulkImportSubjects);
  router.post('/', validateBody(createSubjectSchema), handleCreateSubject);
  router.get('/:id', handleGetSubject);
  router.patch('/:id', validateBody(updateSubjectSchema), handleUpdateSubject);
  router.delete('/:id', handleDeleteSubject);

  // Units management
  router.post('/:id/units', validateBody(createUnitSchema), handleAddUnit);
  router.patch('/:id/units/:unitId', validateBody(updateUnitSchema), handleUpdateUnit);
  router.delete('/:id/units/:unitId', handleDeleteUnit);

  // Topics management
  router.post('/:id/units/:unitId/topics', validateBody(createTopicSchema), handleAddTopic);
  router.patch(
    '/:id/units/:unitId/topics/:topicId',
    validateBody(updateTopicSchema),
    handleUpdateTopic,
  );
  router.delete('/:id/units/:unitId/topics/:topicId', handleDeleteTopic);
  router.patch(
    '/:id/units/:unitId/reorder-topics',
    validateBody(reorderTopicsSchema),
    handleReorderTopics,
  );

  return router;
}

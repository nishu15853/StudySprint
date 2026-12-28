import type { NextFunction, Request, Response } from 'express';
import {
  addTopic,
  addUnit,
  bulkImportSubjects,
  createSubject,
  deleteSubject,
  deleteTopic,
  deleteUnit,
  getSubjectById,
  listSubjects,
  reorderTopics,
  updateSubject,
  updateTopic,
  updateUnit,
} from '../services/subjectService.js';
import { AppError } from '../utils/errors.js';
import type {
  BulkImportSubjectsInput,
  CreateSubjectInput,
  CreateTopicInput,
  CreateUnitInput,
  ReorderTopicsInput,
  UpdateSubjectInput,
  UpdateTopicInput,
  UpdateUnitInput,
} from '../validators/subjectValidator.js';

function getSessionUserId(req: Request): string {
  const userId = req.session?.userId;
  if (!userId) {
    throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
  }
  return userId;
}

export async function handleListSubjects(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const semester = typeof req.query.semester === 'string' ? req.query.semester : undefined;
    const subjects = await listSubjects(userId, { search, semester });
    res.status(200).json({ subjects });
  } catch (err) {
    next(err);
  }
}

export async function handleGetSubject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await getSubjectById(userId, req.params.id);
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateSubject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await createSubject(userId, req.body as CreateSubjectInput);
    res.status(201).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleBulkImportSubjects(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const result = await bulkImportSubjects(userId, req.body as BulkImportSubjectsInput);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateSubject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await updateSubject(userId, req.params.id, req.body as UpdateSubjectInput);
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteSubject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    await deleteSubject(userId, req.params.id);
    res.status(200).json({ message: 'Subject deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleAddUnit(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await addUnit(userId, req.params.id, req.body as CreateUnitInput);
    res.status(201).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateUnit(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await updateUnit(
      userId,
      req.params.id,
      req.params.unitId,
      req.body as UpdateUnitInput,
    );
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteUnit(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await deleteUnit(userId, req.params.id, req.params.unitId);
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleAddTopic(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await addTopic(
      userId,
      req.params.id,
      req.params.unitId,
      req.body as CreateTopicInput,
    );
    res.status(201).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateTopic(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await updateTopic(
      userId,
      req.params.id,
      req.params.unitId,
      req.params.topicId,
      req.body as UpdateTopicInput,
    );
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteTopic(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await deleteTopic(
      userId,
      req.params.id,
      req.params.unitId,
      req.params.topicId,
    );
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function handleReorderTopics(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getSessionUserId(req);
    const subject = await reorderTopics(
      userId,
      req.params.id,
      req.params.unitId,
      req.body as ReorderTopicsInput,
    );
    res.status(200).json({ subject });
  } catch (err) {
    next(err);
  }
}

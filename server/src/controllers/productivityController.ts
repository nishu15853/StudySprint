import type { NextFunction, Request, Response } from 'express';
import {
  createExamination,
  createNote,
  createPersonalTask,
  deleteExamination,
  deleteNote,
  deletePersonalTask,
  getAnalyticsSummary,
  listExaminations,
  listFocusSessions,
  listNotes,
  listPersonalTasks,
  recordFocusSession,
  updateExamination,
  updateNote,
  updatePersonalTask,
} from '../services/productivityService.js';
import { AppError } from '../utils/errors.js';
import type {
  CreateExamInput,
  CreateFocusSessionInput,
  CreateNoteInput,
  CreatePersonalTaskInput,
  UpdateExamInput,
  UpdateNoteInput,
  UpdatePersonalTaskInput,
} from '../validators/productivityValidator.js';

function getUserId(req: Request): string {
  const userId = req.session?.userId;
  if (!userId) throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
  return userId;
}

export async function handleListPersonalTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const tasks = await listPersonalTasks(getUserId(req), {
      view: typeof req.query.view === 'string' ? req.query.view : undefined,
      subjectId: typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined,
      priority: typeof req.query.priority === 'string' ? req.query.priority : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
    });
    res.status(200).json({ tasks });
  } catch (err) {
    next(err);
  }
}

export async function handleCreatePersonalTask(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await createPersonalTask(getUserId(req), req.body as CreatePersonalTaskInput);
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdatePersonalTask(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await updatePersonalTask(
      getUserId(req),
      req.params.id,
      req.body as UpdatePersonalTaskInput,
    );
    res.status(200).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function handleDeletePersonalTask(req: Request, res: Response, next: NextFunction) {
  try {
    await deletePersonalTask(getUserId(req), req.params.id);
    res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleListExaminations(req: Request, res: Response, next: NextFunction) {
  try {
    const examinations = await listExaminations(getUserId(req));
    res.status(200).json({ examinations });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateExamination(req: Request, res: Response, next: NextFunction) {
  try {
    const examination = await createExamination(getUserId(req), req.body as CreateExamInput);
    res.status(201).json({ examination });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateExamination(req: Request, res: Response, next: NextFunction) {
  try {
    const examination = await updateExamination(
      getUserId(req),
      req.params.id,
      req.body as UpdateExamInput,
    );
    res.status(200).json({ examination });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteExamination(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteExamination(getUserId(req), req.params.id);
    res.status(200).json({ message: 'Examination deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleListNotes(req: Request, res: Response, next: NextFunction) {
  try {
    const notes = await listNotes(getUserId(req), {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      subjectId: typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined,
      tag: typeof req.query.tag === 'string' ? req.query.tag : undefined,
    });
    res.status(200).json({ notes });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateNote(req: Request, res: Response, next: NextFunction) {
  try {
    const note = await createNote(getUserId(req), req.body as CreateNoteInput);
    res.status(201).json({ note });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateNote(req: Request, res: Response, next: NextFunction) {
  try {
    const note = await updateNote(getUserId(req), req.params.id, req.body as UpdateNoteInput);
    res.status(200).json({ note });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteNote(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteNote(getUserId(req), req.params.id);
    res.status(200).json({ message: 'Note deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleListFocusSessions(req: Request, res: Response, next: NextFunction) {
  try {
    const sessions = await listFocusSessions(getUserId(req));
    res.status(200).json({ sessions });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateFocusSession(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await recordFocusSession(getUserId(req), req.body as CreateFocusSessionInput);
    res.status(result.duplicate ? 200 : 201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleAnalyticsSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await getAnalyticsSummary(getUserId(req));
    res.status(200).json(summary);
  } catch (err) {
    next(err);
  }
}


import { z } from 'zod';

const localDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD local date format')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }, 'Enter a valid calendar date');

const nullableId = z.union([z.string().trim().min(1).max(80), z.null()]).optional();

export const createPersonalTaskSchema = z
  .object({
    title: z.string({ required_error: 'Task title is required' }).trim().min(1).max(160),
    description: z.string().trim().max(1000).optional().default(''),
    subjectId: nullableId.default(null),
    topicId: nullableId.default(null),
    priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
    dueDate: z.union([localDateSchema, z.null()]).optional().default(null),
    status: z.enum(['todo', 'in_progress', 'completed']).optional().default('todo'),
  })
  .strict();

export const updatePersonalTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    subjectId: nullableId,
    topicId: nullableId,
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueDate: z.union([localDateSchema, z.null()]).optional(),
    status: z.enum(['todo', 'in_progress', 'completed']).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide a task field to update' });

export const examTypeSchema = z.enum([
  'mid_semester',
  'end_semester',
  'class_test',
  'practical',
  'viva',
  'assignment_deadline',
  'other',
]);

export const createExamSchema = z
  .object({
    name: z.string({ required_error: 'Examination name is required' }).trim().min(1).max(140),
    subjectId: nullableId.default(null),
    type: examTypeSchema.optional().default('mid_semester'),
    date: localDateSchema,
    startTime: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, 'Use HH:mm 24-hour time')
      .optional()
      .default('09:30'),
    durationMinutes: z.coerce.number().int().min(5).max(720).optional().default(120),
    venue: z.string().trim().max(160).optional().default(''),
    maxMarks: z.union([z.coerce.number().min(0).max(1000), z.null()]).optional().default(null),
    instructions: z.string().trim().max(1000).optional().default(''),
    unitIds: z.array(z.string().trim().min(1).max(80)).max(60).optional().default([]),
  })
  .strict();

export const updateExamSchema = z
  .object({
    name: z.string().trim().min(1).max(140).optional(),
    subjectId: nullableId,
    type: examTypeSchema.optional(),
    date: localDateSchema.optional(),
    startTime: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, 'Use HH:mm 24-hour time')
      .optional(),
    durationMinutes: z.coerce.number().int().min(5).max(720).optional(),
    venue: z.string().trim().max(160).optional(),
    maxMarks: z.union([z.coerce.number().min(0).max(1000), z.null()]).optional(),
    instructions: z.string().trim().max(1000).optional(),
    unitIds: z.array(z.string().trim().min(1).max(80)).max(60).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide an exam field to update' });

export const createNoteSchema = z
  .object({
    title: z.string({ required_error: 'Note title is required' }).trim().min(1).max(160),
    content: z.string().max(50000).optional().default(''),
    subjectId: nullableId.default(null),
    unitId: nullableId.default(null),
    topicId: nullableId.default(null),
    tags: z.array(z.string().trim().min(1).max(32)).max(15).optional().default([]),
    pinned: z.boolean().optional().default(false),
  })
  .strict();

export const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    content: z.string().max(50000).optional(),
    subjectId: nullableId,
    unitId: nullableId,
    topicId: nullableId,
    tags: z.array(z.string().trim().min(1).max(32)).max(15).optional(),
    pinned: z.boolean().optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide a note field to update' });

export const createFocusSessionSchema = z
  .object({
    clientSessionId: z.string().trim().min(4).max(100),
    subjectId: nullableId.default(null),
    taskId: nullableId.default(null),
    startedAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
    endedAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
    focusedSeconds: z.coerce.number().int().min(1).max(60 * 60 * 12),
    plannedSeconds: z.coerce.number().int().min(1).max(60 * 60 * 12),
  })
  .strict();

export type CreatePersonalTaskInput = z.infer<typeof createPersonalTaskSchema>;
export type UpdatePersonalTaskInput = z.infer<typeof updatePersonalTaskSchema>;
export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type CreateFocusSessionInput = z.infer<typeof createFocusSessionSchema>;


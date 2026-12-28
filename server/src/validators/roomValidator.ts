import { z } from 'zod';

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid 6-digit hex code');

const httpUrlSchema = z
  .string({ required_error: 'Resource URL is required' })
  .trim()
  .max(1000, 'URL cannot exceed 1000 characters')
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Only valid http:// or https:// URLs are allowed');

const optionalDueDateSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine((val) => {
    if (val === undefined || val === null || val === '') return true;
    const d = new Date(val);
    return !Number.isNaN(d.getTime());
  }, 'Enter a valid due date');

export const createRoomSchema = z
  .object({
    name: z
      .string({ required_error: 'Room name is required' })
      .trim()
      .min(2, 'Room name must be at least 2 characters')
      .max(100, 'Room name cannot exceed 100 characters'),
    description: z.string().trim().max(500).optional().default(''),
    university: z.string().trim().max(120).optional().default(''),
    course: z.string().trim().max(120).optional().default(''),
    semester: z.string().trim().max(40).optional().default(''),
    subject: z.string().trim().max(120).optional().default(''),
    color: hexColorSchema.optional().default('#6C5CE7'),
  })
  .strict();

export const updateRoomSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    university: z.string().trim().max(120).optional(),
    course: z.string().trim().max(120).optional(),
    semester: z.string().trim().max(40).optional(),
    subject: z.string().trim().max(120).optional(),
    color: hexColorSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one room field to update',
  });

export const joinRoomSchema = z
  .object({
    inviteCode: z
      .string({ required_error: 'Invitation code is required' })
      .trim()
      .toUpperCase()
      .min(4, 'Invitation code is too short')
      .max(32, 'Invitation code is too long'),
  })
  .strict();

export const createSharedTaskSchema = z
  .object({
    title: z
      .string({ required_error: 'Task title is required' })
      .trim()
      .min(1, 'Task title is required')
      .max(160, 'Task title cannot exceed 160 characters'),
    description: z.string().trim().max(1000).optional().default(''),
    assignedTo: z.union([z.string().trim().min(1), z.null()]).optional().default(null),
    relatedSubject: z.string().trim().max(120).optional().default(''),
    relatedTopic: z.string().trim().max(160).optional().default(''),
    priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
    dueDate: optionalDueDateSchema,
    status: z.enum(['todo', 'in_progress', 'completed']).optional().default('todo'),
  })
  .strict();

export const updateSharedTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    assignedTo: z.union([z.string().trim().min(1), z.null()]).optional(),
    relatedSubject: z.string().trim().max(120).optional(),
    relatedTopic: z.string().trim().max(160).optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueDate: optionalDueDateSchema,
    status: z.enum(['todo', 'in_progress', 'completed']).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one task field to update',
  });

export const createResourceSchema = z
  .object({
    title: z
      .string({ required_error: 'Resource title is required' })
      .trim()
      .min(1, 'Resource title is required')
      .max(140, 'Resource title cannot exceed 140 characters'),
    description: z.string().trim().max(500).optional().default(''),
    url: httpUrlSchema,
    category: z
      .enum(['youtube', 'pdf', 'website', 'documentation', 'notes', 'pyq', 'other'])
      .optional()
      .default('other'),
    subject: z.string().trim().max(120).optional().default(''),
  })
  .strict();

export const shareSyllabusSchema = z
  .object({
    subjectId: z.string({ required_error: 'Select a subject to share' }).trim().min(1),
  })
  .strict();

export const sharedUnitCreateSchema = z
  .object({
    number: z.string().trim().min(1).max(24).optional(),
    title: z.string().trim().min(1).max(180),
  })
  .strict();

export const sharedUnitUpdateSchema = z
  .object({
    number: z.string().trim().min(1).max(24).optional(),
    title: z.string().trim().min(1).max(180).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide a unit field to update' });

export const sharedTopicCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    subtopics: z.array(z.string().trim().min(1).max(200)).max(50).optional().default([]),
  })
  .strict();

export const sharedTopicUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    subtopics: z.array(z.string().trim().min(1).max(200)).max(50).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide a topic field to update' });

export const memberProgressUpdateSchema = z
  .object({
    status: z.enum(['not_started', 'in_progress', 'completed', 'needs_revision']),
  })
  .strict();

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type CreateSharedTaskInput = z.infer<typeof createSharedTaskSchema>;
export type UpdateSharedTaskInput = z.infer<typeof updateSharedTaskSchema>;
export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type ShareSyllabusInput = z.infer<typeof shareSyllabusSchema>;
export type SharedUnitCreateInput = z.infer<typeof sharedUnitCreateSchema>;
export type SharedUnitUpdateInput = z.infer<typeof sharedUnitUpdateSchema>;
export type SharedTopicCreateInput = z.infer<typeof sharedTopicCreateSchema>;
export type SharedTopicUpdateInput = z.infer<typeof sharedTopicUpdateSchema>;
export type MemberProgressUpdateInput = z.infer<typeof memberProgressUpdateSchema>;

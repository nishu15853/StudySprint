import { z } from 'zod';

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid 6-digit hex code (e.g. #6C5CE7)');

export const topicStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'needs_revision',
]);

export const subtopicInputSchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    title: z.string().trim().min(1).max(260),
    sourcePage: z.number().int().min(1).max(2000).optional(),
  })
  .strict();

export const topicInputSchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    title: z
      .string({ required_error: 'Topic title is required' })
      .trim()
      .min(1, 'Topic title cannot be empty')
      .max(240, 'Topic title cannot exceed 240 characters'),
    originalDescription: z.string().trim().max(4000).optional().default(''),
    status: topicStatusSchema.optional().default('not_started'),
    subtopics: z.array(z.string().trim().min(1).max(260)).max(80).optional().default([]),
    subtopicItems: z.array(subtopicInputSchema).max(80).optional(),
    sourcePage: z.number().int().min(1).max(2000).optional(),
    order: z.number().int().min(0).max(10000).optional(),
    flaggedForReview: z.boolean().optional().default(false),
    reviewRequired: z.boolean().optional(),
  })
  .strict();

export const unitInputSchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    number: z.string().trim().min(1).max(24).optional().default('1'),
    title: z
      .string({ required_error: 'Unit title is required' })
      .trim()
      .min(1, 'Unit title cannot be empty')
      .max(220, 'Unit title cannot exceed 220 characters'),
    hours: z.number().min(0).max(500).optional(),
    sourcePage: z.number().int().min(1).max(2000).optional(),
    order: z.number().int().min(0).max(1000).optional(),
    topics: z.array(topicInputSchema).max(200).optional().default([]),
    flaggedForReview: z.boolean().optional().default(false),
    reviewRequired: z.boolean().optional(),
  })
  .strict();

export const createSubjectSchema = z
  .object({
    name: z
      .string({ required_error: 'Subject name is required' })
      .trim()
      .min(1, 'Subject name is required')
      .max(160, 'Subject name cannot exceed 160 characters'),
    code: z.string().trim().max(32, 'Subject code cannot exceed 32 characters').optional().default(''),
    semester: z
      .string()
      .trim()
      .max(40, 'Semester cannot exceed 40 characters')
      .optional()
      .default(''),
    university: z.string().trim().max(160).optional().default(''),
    degree: z.string().trim().max(120).optional().default(''),
    courseCategory: z.string().trim().max(40).optional().default(''),
    ltp: z.string().trim().max(32).optional().default(''),
    credits: z.number().min(0).max(60).optional(),
    totalHours: z.number().min(0).max(1000).optional(),
    color: hexColorSchema.optional().default('#6C5CE7'),
    description: z
      .string()
      .trim()
      .max(600, 'Description cannot exceed 600 characters')
      .optional()
      .default(''),
    units: z.array(unitInputSchema).max(60).optional().default([]),
    allowDuplicate: z.boolean().optional().default(false),
  })
  .strict();

export const bulkImportSubjectsSchema = z
  .object({
    subjects: z
      .array(
        createSubjectSchema.extend({
          clientId: z.string().trim().min(1).max(100),
          resolution: z.enum(['skip', 'copy', 'replace']).optional(),
          replaceSubjectId: z.string().trim().min(1).max(80).optional(),
        }),
      )
      .min(1, 'Select at least one subject to import')
      .max(30, 'You can import up to 30 subjects at a time'),
  })
  .strict();

export const updateSubjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Subject name cannot be empty')
      .max(160, 'Subject name cannot exceed 160 characters')
      .optional(),
    code: z.string().trim().max(32, 'Subject code cannot exceed 32 characters').optional(),
    semester: z.string().trim().max(40, 'Semester cannot exceed 40 characters').optional(),
    university: z.string().trim().max(160).optional(),
    degree: z.string().trim().max(120).optional(),
    courseCategory: z.string().trim().max(40).optional(),
    ltp: z.string().trim().max(32).optional(),
    credits: z.number().min(0).max(60).optional(),
    totalHours: z.number().min(0).max(1000).optional(),
    color: hexColorSchema.optional(),
    description: z.string().trim().max(600, 'Description cannot exceed 600 characters').optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one subject field to update',
  });

export const createUnitSchema = z
  .object({
    number: z.string().trim().min(1).max(24).optional(),
    title: z
      .string({ required_error: 'Unit title is required' })
      .trim()
      .min(1, 'Unit title cannot be empty')
      .max(220, 'Unit title cannot exceed 220 characters'),
    hours: z.number().min(0).max(500).optional(),
  })
  .strict();

export const updateUnitSchema = z
  .object({
    number: z.string().trim().min(1).max(24).optional(),
    title: z.string().trim().min(1).max(220).optional(),
    hours: z.number().min(0).max(500).optional(),
    flaggedForReview: z.boolean().optional(),
    reviewRequired: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one unit field to update',
  });

export const createTopicSchema = z
  .object({
    title: z
      .string({ required_error: 'Topic title is required' })
      .trim()
      .min(1, 'Topic title cannot be empty')
      .max(240, 'Topic title cannot exceed 240 characters'),
    originalDescription: z.string().trim().max(4000).optional().default(''),
    status: topicStatusSchema.optional().default('not_started'),
    subtopics: z.array(z.string().trim().min(1).max(260)).max(80).optional().default([]),
    subtopicItems: z.array(subtopicInputSchema).max(80).optional(),
  })
  .strict();

export const updateTopicSchema = z
  .object({
    title: z.string().trim().min(1).max(240).optional(),
    originalDescription: z.string().trim().max(4000).optional(),
    status: topicStatusSchema.optional(),
    subtopics: z.array(z.string().trim().min(1).max(260)).max(80).optional(),
    subtopicItems: z.array(subtopicInputSchema).max(80).optional(),
    flaggedForReview: z.boolean().optional(),
    reviewRequired: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one topic field to update',
  });

export const reorderTopicsSchema = z
  .object({
    topicIds: z.array(z.string().trim().min(1).max(80)).min(1).max(200),
  })
  .strict();

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type BulkImportSubjectsInput = z.infer<typeof bulkImportSubjectsSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
export type CreateTopicInput = z.infer<typeof createTopicSchema>;
export type UpdateTopicInput = z.infer<typeof updateTopicSchema>;
export type ReorderTopicsInput = z.infer<typeof reorderTopicsSchema>;

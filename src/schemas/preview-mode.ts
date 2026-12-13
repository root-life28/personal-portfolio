import { z } from 'zod';
import { nonEmptyStringSchema } from './common.ts';

/**
 * Datasets that may be replaced by their `*.demo.json` sample counterparts
 * while public preview mode is enabled.
 */
export const PREVIEW_DATASETS = [
  'projects',
  'experience',
  'certifications',
  'awards',
  'memberships',
] as const;

export const previewDatasetSchema = z.enum(PREVIEW_DATASETS);

/**
 * Contract for `src/data/preview-mode.json`. Preview mode is disabled unless
 * the file exists and explicitly sets `enabled: true`.
 */
export const previewModeConfigSchema = z
  .object({
    enabled: z.boolean().default(false),
    label: nonEmptyStringSchema.default('Sample Data — Design Preview'),
    notice: nonEmptyStringSchema.default(
      'This page shows fictional sample records for design review only.',
    ),
    datasets: z
      .array(previewDatasetSchema)
      .default([])
      .refine((items) => new Set(items).size === items.length, {
        message: 'datasets must not contain duplicates',
      }),
  })
  .strict();

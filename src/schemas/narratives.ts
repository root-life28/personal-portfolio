import { z } from 'zod';
import { namespacedIdSchema, recordIdSchema } from './common.ts';

export const NARRATIVE_COLLECTIONS = [
  'research',
  'publications',
  'projects',
] as const;

export const narrativeCollectionSchema = z.enum(NARRATIVE_COLLECTIONS);

export const COLLECTION_TO_ID_PREFIX = {
  research: 'research',
  publications: 'publication',
  projects: 'project',
} as const;

/**
 * Minimal strict frontmatter schema for narrative Markdown files.
 * Authoritative metadata (title, slug, dates, status, visibility, authors, tags)
 * remains exclusively in JSON; narratives join only by immutable recordId.
 */
export const narrativeFrontmatterSchema = z
  .object({
    recordId: recordIdSchema,
  })
  .strict();

export function createNarrativeFrontmatterSchema(
  collection: (typeof NARRATIVE_COLLECTIONS)[number],
) {
  const prefix = COLLECTION_TO_ID_PREFIX[collection];
  return z
    .object({
      recordId: namespacedIdSchema(prefix),
    })
    .strict();
}

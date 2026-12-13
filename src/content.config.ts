import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { createNarrativeFrontmatterSchema } from './schemas/narratives.ts';

const research = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research' }),
  schema: createNarrativeFrontmatterSchema('research'),
});

const publications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/publications' }),
  schema: createNarrativeFrontmatterSchema('publications'),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: createNarrativeFrontmatterSchema('projects'),
});

export const collections = {
  research,
  publications,
  projects,
};

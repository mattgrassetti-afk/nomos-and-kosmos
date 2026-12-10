import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { ARTICLE_TOPICS } from '@/lib/taxonomy';

export const articleReferenceSchema = z.object({
  author: z.string(),
  title: z.string(),
  year: z.string().optional(),
  note: z.string().optional(),
  url: z.string().optional(),
  addedDate: z.string().optional(),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    lang: z.enum(['it', 'en']),
    translationKey: z.string(),
    date: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    topics: z.array(z.enum(ARTICLE_TOPICS)).min(1).default(['articoli']),
    category: z.enum(['filosofia-del-diritto', 'filosofia', 'diritto', 'sci-fi', 'fantasy']).optional(),
    status: z.enum(['frammento', 'indagine', 'saggio']).default('saggio'),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    abstract: z.string(),
    coverImage: z.string().optional(),
    coverCaption: z.string().optional(),
    epigraph: z
      .object({
        quote: z.string(),
        author: z.string(),
        source: z.string().optional(),
      })
      .optional(),
    tags: z.array(z.string()).default([]),
    references: z.array(articleReferenceSchema).default([]),
  }),
});

const references = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/references' }),
  schema: z.object({
    title: z.string(),
    author: z.string(),
    year: z.string(),
    lang: z.enum(['it', 'en']),
    translationKey: z.string(),
    kind: z.enum(['monografia', 'saggio', 'romanzo', 'sentenza', 'concetto']),
    domain: z.enum(['filosofia-del-diritto', 'filosofia', 'diritto', 'sci-fi', 'fantasy']),
    publisher: z.string().optional(),
    identifier: z.string().optional(),
    keyQuote: z.string().optional(),
    summary: z.string(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = {
  articles,
  references,
};

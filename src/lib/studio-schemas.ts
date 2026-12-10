import { z } from 'zod';
import { ARTICLE_TOPICS } from '@/lib/taxonomy';

const safeHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL non valido: deve iniziare con http:// o https://' }
  );

const safeInternalOrHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/') && !val.startsWith('//')) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL o percorso non valido' }
  );

export const topicSchema = z.enum(ARTICLE_TOPICS);

export const articleReferenceInputSchema = z.object({
  author: z.string().trim().min(1).max(240),
  title: z.string().trim().min(1).max(400),
  year: z.string().trim().max(40).optional().default(''),
  note: z.string().trim().max(1200).optional().default(''),
  url: safeHttpUrl.optional().default(''),
  addedDate: z.string().trim().max(40).optional().default(''),
});

const localizedArticleSchema = z.object({
  slug: z.string().trim().max(120).optional().default(''),
  title: z.string().trim().min(1, 'Titolo obbligatorio').max(300),
  subtitle: z.string().trim().max(400).optional().default(''),
  abstract: z.string().trim().min(1, 'Abstract obbligatorio').max(2500),
  coverCaption: z.string().trim().max(500).optional().default(''),
  epigraph: z
    .object({
      quote: z.string().trim().max(1200).optional().default(''),
      author: z.string().trim().max(240).optional().default(''),
      source: z.string().trim().max(300).optional().default(''),
    })
    .optional(),
  body: z.string().max(250000).optional().default(''),
});

export const unifiedArticlePayloadSchema = z.object({
  mode: z.enum(['it', 'en', 'both']),
  translationKey: z.string().trim().max(120).optional().default(''),
  originalSlugs: z
    .object({
      it: z.string().trim().max(120).optional(),
      en: z.string().trim().max(120).optional(),
    })
    .optional(),
  shared: z.object({
    date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data non valida (YYYY-MM-DD)'),
    updatedDate: z
      .string()
      .trim()
      .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Data aggiornamento non valida')
      .optional()
      .default(''),
    topics: z.array(topicSchema).min(1, 'Seleziona almeno uno dei 7 tag principali').max(7),
    status: z.enum(['frammento', 'indagine', 'saggio']).default('saggio'),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    coverImage: safeInternalOrHttpUrl.optional().default(''),
    tags: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
    references: z.array(articleReferenceInputSchema).max(100).default([]),
  }),
  it: localizedArticleSchema.optional(),
  en: localizedArticleSchema.optional(),
});

export const referenceFrontmatterInputSchema = z.object({
  title: z.string().trim().min(1, 'Titolo obbligatorio').max(300),
  author: z.string().trim().min(1, 'Autore obbligatorio').max(240),
  year: z.string().trim().min(1, 'Anno obbligatorio').max(40),
  lang: z.enum(['it', 'en']).optional(),
  translationKey: z.string().trim().max(120).optional().default(''),
  kind: z.enum(['monografia', 'saggio', 'romanzo', 'sentenza', 'concetto']),
  domain: z.enum(['filosofia-del-diritto', 'filosofia', 'diritto', 'sci-fi', 'fantasy']),
  publisher: z.string().trim().max(240).optional().default(''),
  identifier: z.string().trim().max(240).optional().default(''),
  keyQuote: z.string().trim().max(2000).optional().default(''),
  summary: z.string().trim().min(1, 'Sintesi obbligatoria').max(2000),
  tags: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
});

export const referencePayloadSchema = z.object({
  slug: z.string().trim().max(120).optional().default(''),
  lang: z.enum(['it', 'en']),
  originalSlug: z.string().trim().max(120).optional(),
  originalLang: z.enum(['it', 'en']).optional(),
  frontmatter: referenceFrontmatterInputSchema,
  body: z.string().max(150000).optional().default(''),
});

const localizedProfileSchema = z.object({
  role: z.string().trim().min(1).max(240),
  affiliation: z.string().trim().min(1).max(300),
  tagline: z.string().trim().min(1).max(400),
  heroStatement: z.string().trim().min(1).max(600),
  heroQuoteAttribution: z.string().trim().max(240).optional().default(''),
  bio: z.array(z.string().trim().min(1).max(4000)).min(1).max(20),
  phd: z.object({
    title: z.string().trim().max(300).default(''),
    cycle: z.string().trim().max(120).default(''),
    institution: z.string().trim().min(1).max(300),
    abstract: z.string().trim().min(1).max(6000),
    keywords: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  }),
  researchLines: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().min(1).max(1500),
      })
    )
    .max(20)
    .default([]),
  publications: z
    .array(
      z.object({
        year: z.string().trim().min(1).max(20),
        title: z.string().trim().min(1).max(350),
        venue: z.string().trim().min(1).max(300),
        type: z.string().trim().min(1).max(80),
        url: safeHttpUrl.optional().default(''),
      })
    )
    .max(50)
    .default([]),
  talks: z
    .array(
      z.object({
        date: z.string().trim().min(1).max(60),
        title: z.string().trim().min(1).max(350),
        event: z.string().trim().min(1).max(300),
      })
    )
    .max(50)
    .default([]),
});

export const siteProfileSchema = z.object({
  siteTitle: z.string().trim().min(1).max(120),
  authorName: z.string().trim().min(1).max(160),
  instagramHandle: z.string().trim().min(1).max(100),
  instagramUrl: safeHttpUrl,
  location: z.string().trim().max(120).default(''),
  it: localizedProfileSchema,
  en: localizedProfileSchema,
});

const localizedProjectSchema = z.object({
  slug: z.string().trim().max(120).default(''),
  emblem: z.string().trim().max(80).default('Progetto'),
  category: z.string().trim().max(120).default('Ricerca'),
  title: z.string().trim().max(300).default(''),
  format: z.string().trim().max(240).default(''),
  targetRelease: z.string().trim().max(120).default(''),
  institution: z.string().trim().max(240).default(''),
  domainLabel: z.string().trim().max(200).default(''),
  summary: z.string().trim().max(1200).default(''),
  longDescription: z.string().trim().max(8000).default(''),
  researchQuestions: z.array(z.string().trim().max(500)).max(20).default([]),
  highlights: z.array(z.string().trim().max(500)).max(20).default([]),
  chapters: z
    .array(
      z.object({
        code: z.string().trim().min(1).max(40),
        title: z.string().trim().min(1).max(240),
        summary: z.string().trim().max(1000).default(''),
        status: z.enum(['da_iniziare', 'in_corso', 'completato']),
      })
    )
    .max(30)
    .default([]),
  roadmap: z
    .array(
      z.object({
        phase: z.string().trim().min(1).max(80),
        title: z.string().trim().min(1).max(300),
        period: z.string().trim().max(80).optional().default(''),
        status: z.enum(['completata', 'in_corso', 'prossima']),
      })
    )
    .max(30)
    .default([]),
  specs: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(100),
        value: z.string().trim().min(1).max(300),
      })
    )
    .max(20)
    .default([]),
  materials: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(240),
        kind: z.enum(['pdf', 'working-paper', 'slides', 'external']),
        url: safeInternalOrHttpUrl,
        note: z.string().trim().max(400).optional().default(''),
      })
    )
    .max(30)
    .default([]),
});

export const unifiedProjectSchema = z.object({
  id: z.string().trim().min(1).max(120),
  mode: z.enum(['it', 'en', 'both']),
  phase: z.enum(['Ideazione', 'Ricerca & Fonti', 'Stesura', 'Revisione', 'Pubblicato']),
  progress: z.number().min(0).max(100),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  relatedArticleKeys: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  it: localizedProjectSchema,
  en: localizedProjectSchema,
});

export const projectsListSchema = z.array(unifiedProjectSchema).max(50);

export const uploadAssetPayloadSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  dataUrl: z.string().min(20).max(7_000_000),
  folder: z.enum(['covers', 'uploads', 'docs']).default('covers'),
});

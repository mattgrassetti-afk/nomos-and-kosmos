import type { CollectionEntry } from 'astro:content';
import { ROUTES, type Lang } from '@/i18n/translations';
import type { TopicKey } from '@/lib/taxonomy';

export function getSlugFromId(id: string): string {
  const parts = id.split('/');
  const fileName = parts[parts.length - 1] ?? id;
  return fileName.replace(/\.md$/i, '');
}

export function getArticleTopics(article: CollectionEntry<'articles'>): TopicKey[] {
  if (Array.isArray(article.data.topics) && article.data.topics.length > 0) {
    return article.data.topics;
  }
  switch (article.data.category) {
    case 'filosofia-del-diritto':
      return ['filosofia', 'diritto'];
    case 'filosofia':
      return ['filosofia'];
    case 'diritto':
      return ['diritto'];
    case 'sci-fi':
      return ['fantascienza'];
    case 'fantasy':
      return ['fantasy'];
    default:
      return ['articoli'];
  }
}

export function estimateReadingTime(body: string | undefined): number {
  if (!body) return 1;
  const clean = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[[^\]]+\]\([^)]+\)/g, ' ')
    .replace(/[#*_>`~-]/g, ' ');
  const words = clean.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

export function getArticleUrl(lang: Lang, slug: string): string {
  return `${ROUTES[lang].articles}/${slug}`;
}

export function getReferenceUrl(lang: Lang, slug: string): string {
  return `${ROUTES[lang].library}/${slug}`;
}

export function getProjectUrl(lang: Lang, slug: string): string {
  return `${ROUTES[lang].projects}/${slug}`;
}

export function findArticleTranslation(
  allArticles: CollectionEntry<'articles'>[],
  current: CollectionEntry<'articles'>
): CollectionEntry<'articles'> | undefined {
  const targetLang: Lang = current.data.lang === 'it' ? 'en' : 'it';
  return allArticles.find(
    (entry) =>
      entry.data.lang === targetLang &&
      entry.data.translationKey === current.data.translationKey
  );
}

export function findReferenceTranslation(
  allRefs: CollectionEntry<'references'>[],
  current: CollectionEntry<'references'>
): CollectionEntry<'references'> | undefined {
  const targetLang: Lang = current.data.lang === 'it' ? 'en' : 'it';
  return allRefs.find(
    (entry) =>
      entry.data.lang === targetLang &&
      entry.data.translationKey === current.data.translationKey
  );
}

export function buildCitations(params: {
  author: string;
  siteTitle: string;
  title: string;
  date: Date;
  slug: string;
  lang: Lang;
  urlPath: string;
}) {
  const year = params.date.getFullYear();
  const isoDate = params.date.toISOString().slice(0, 10);
  const cleanKey = params.slug.replace(/[^a-z0-9]/gi, '').slice(0, 18) || 'article';
  const lastName = params.author.trim().split(/\s+/).slice(-1)[0] || 'Author';
  const bibKey = `${lastName.toLowerCase()}${year}${cleanKey}`;

  const chicago =
    params.lang === 'it'
      ? `${params.author}, «${params.title}», in ${params.siteTitle}, ${year} (${params.urlPath}).`
      : `${params.author}. "${params.title}." ${params.siteTitle}, ${year}. ${params.urlPath}.`;

  const apa = `${params.author} (${year}). ${params.title}. ${params.siteTitle}. ${params.urlPath}`;

  const bibtex = `@online{${bibKey},
  author  = {${params.author}},
  title   = {${params.title}},
  journal = {${params.siteTitle}},
  year    = {${year}},
  date    = {${isoDate}},
  url     = {${params.urlPath}}
}`;

  return { chicago, apa, bibtex };
}

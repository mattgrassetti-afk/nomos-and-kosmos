import rawProjects from '@/data/projects.json';
import type { Lang } from '@/i18n/translations';
import type { LocalizedProjectContent, UnifiedProject } from '@/types/projects';

export const allProjects: UnifiedProject[] = rawProjects as UnifiedProject[];

export interface PublicProjectView {
  id: string;
  mode: 'it' | 'en' | 'both';
  phase: UnifiedProject['phase'];
  progress: number;
  featured: boolean;
  relatedArticleKeys: string[];
  content: LocalizedProjectContent;
  alternateSlug?: string;
}

export function getPublicProjectsForLang(lang: Lang): PublicProjectView[] {
  return allProjects
    .filter((proj) => !proj.draft && (proj.mode === 'both' || proj.mode === lang))
    .map((proj) => {
      const otherLang: Lang = lang === 'it' ? 'en' : 'it';
      const hasOther = proj.mode === 'both' || proj.mode === otherLang;
      return {
        id: proj.id,
        mode: proj.mode,
        phase: proj.phase,
        progress: proj.progress,
        featured: proj.featured,
        relatedArticleKeys: proj.relatedArticleKeys || [],
        content: proj[lang],
        alternateSlug: hasOther ? proj[otherLang]?.slug : undefined,
      };
    })
    .filter((p) => Boolean(p.content?.title && p.content?.slug));
}

export function getPublicProjectBySlug(lang: Lang, slug: string): PublicProjectView | undefined {
  return getPublicProjectsForLang(lang).find((p) => p.content.slug === slug);
}

export function buildProjectCitations(params: {
  author: string;
  siteTitle: string;
  title: string;
  year: string;
  slug: string;
  lang: Lang;
  urlPath: string;
}) {
  const cleanYear = params.year.match(/\d{4}/)?.[0] || String(new Date().getFullYear());
  const cleanKey = params.slug.replace(/[^a-z0-9]/gi, '').slice(0, 16) || 'project';
  const lastName = params.author.trim().split(/\s+/).slice(-1)[0] || 'Author';
  const bibKey = `${lastName.toLowerCase()}${cleanYear}${cleanKey}`;

  const chicago =
    params.lang === 'it'
      ? `${params.author}, «${params.title}» [Progetto di ricerca], ${params.siteTitle}, ${params.year} (${params.urlPath}).`
      : `${params.author}. "${params.title}" [Research project]. ${params.siteTitle}, ${params.year}. ${params.urlPath}.`;

  const apa = `${params.author} (${cleanYear}). ${params.title} [Research project]. ${params.siteTitle}. ${params.urlPath}`;

  const bibtex = `@misc{${bibKey},
  author       = {${params.author}},
  title        = {${params.title}},
  howpublished = {${params.siteTitle}},
  year         = {${cleanYear}},
  url          = {${params.urlPath}}
}`;

  return { chicago, apa, bibtex };
}

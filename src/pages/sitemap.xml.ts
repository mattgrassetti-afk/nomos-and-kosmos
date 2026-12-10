import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { ROUTES } from '@/i18n/translations';
import {
  findArticleTranslation,
  getArticleUrl,
  getProjectUrl,
  getSlugFromId,
} from '@/lib/content-helpers';
import { getPublicProjectsForLang } from '@/lib/projects';
import { getSiteBibliography } from '@/lib/bibliography';

export const prerender = true;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  alternates?: Array<{ hreflang: string; href: string }>;
}

export const GET: APIRoute = async ({ site }) => {
  const origin = (site ? site.toString() : 'https://www.iuscommune.it').replace(/\/$/, '');
  const abs = (path: string) => `${origin}${path.startsWith('/') ? path : `/${path}`}`;

  const entries: SitemapEntry[] = [];

  const staticPairs: Array<{ it: string; en: string; priority: string; changefreq: 'weekly' | 'monthly' }> = [
    { it: ROUTES.it.home, en: ROUTES.en.home, priority: '1.0', changefreq: 'weekly' },
    { it: ROUTES.it.articles, en: ROUTES.en.articles, priority: '0.9', changefreq: 'weekly' },
    { it: ROUTES.it.projects, en: ROUTES.en.projects, priority: '0.9', changefreq: 'weekly' },
    { it: ROUTES.it.research, en: ROUTES.en.research, priority: '0.8', changefreq: 'monthly' },
    { it: ROUTES.it.library, en: ROUTES.en.library, priority: '0.8', changefreq: 'weekly' },
  ];

  for (const pair of staticPairs) {
    const alts = [
      { hreflang: 'it', href: abs(pair.it) },
      { hreflang: 'en', href: abs(pair.en) },
      { hreflang: 'x-default', href: abs(pair.it) },
    ];
    entries.push({ loc: abs(pair.it), changefreq: pair.changefreq, priority: pair.priority, alternates: alts });
    entries.push({ loc: abs(pair.en), changefreq: pair.changefreq, priority: pair.priority, alternates: alts });
  }

  // Published articles
  const articles = await getCollection('articles', ({ data }) => !data.draft);
  for (const article of articles) {
    const lang = article.data.lang;
    const otherLang = lang === 'it' ? 'en' : 'it';
    const slug = getSlugFromId(article.id);
    const url = abs(getArticleUrl(lang, slug));
    const translation = findArticleTranslation(articles, article);
    const alternates = translation
      ? [
          { hreflang: lang, href: url },
          { hreflang: otherLang, href: abs(getArticleUrl(otherLang, getSlugFromId(translation.id))) },
        ]
      : [{ hreflang: lang, href: url }];

    entries.push({
      loc: url,
      lastmod: (article.data.updatedDate ?? article.data.date).toISOString(),
      changefreq: 'monthly',
      priority: article.data.featured ? '0.9' : '0.8',
      alternates,
    });
  }

  // Published projects
  for (const lang of ['it', 'en'] as const) {
    const otherLang = lang === 'it' ? 'en' : 'it';
    for (const proj of getPublicProjectsForLang(lang)) {
      const url = abs(getProjectUrl(lang, proj.content.slug));
      const alternates = proj.alternateSlug
        ? [
            { hreflang: lang, href: url },
            { hreflang: otherLang, href: abs(getProjectUrl(otherLang, proj.alternateSlug)) },
          ]
        : [{ hreflang: lang, href: url }];
      entries.push({
        loc: url,
        changefreq: 'monthly',
        priority: proj.featured ? '0.85' : '0.75',
        alternates,
      });
    }
  }

  // Cited library reading notes
  for (const lang of ['it', 'en'] as const) {
    const bib = await getSiteBibliography(lang);
    for (const entry of bib) {
      if (!entry.readingNote) continue;
      const url = abs(entry.readingNote.url);
      entries.push({
        loc: url,
        changefreq: 'monthly',
        priority: '0.6',
        alternates: [{ hreflang: lang, href: url }],
      });
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries
  .map((entry) => {
    const altXml = (entry.alternates ?? [])
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${escapeXml(a.hreflang)}" href="${escapeXml(a.href)}" />`)
      .join('\n');
    const lastmodXml = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
    return `  <url>
    <loc>${escapeXml(entry.loc)}</loc>${lastmodXml}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
${altXml}
  </url>`;
  })
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

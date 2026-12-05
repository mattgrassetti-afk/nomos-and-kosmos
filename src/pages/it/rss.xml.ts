import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getArticleUrl, getSlugFromId } from '@/lib/content-helpers';
import { profile } from '@/lib/profile';

export const prerender = true;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const origin = (site ? site.toString() : 'https://interpares.netlify.app').replace(/\/$/, '');
  const articles = (await getCollection('articles', ({ data }) => data.lang === 'it' && !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );

  const itemsXml = articles
    .map((article) => {
      const slug = getSlugFromId(article.id);
      const link = `${origin}${getArticleUrl('it', slug)}`;
      return `    <item>
      <title>${escapeXml(article.data.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${article.data.date.toUTCString()}</pubDate>
      <description>${escapeXml(article.data.abstract)}</description>
      <author>${escapeXml(profile.email)} (${escapeXml(profile.authorName)})</author>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(profile.siteTitle)} (IT)</title>
    <link>${escapeXml(`${origin}/it/`)}</link>
    <description>${escapeXml(profile.it.tagline)}</description>
    <language>it</language>
    <atom:link href="${escapeXml(`${origin}/it/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

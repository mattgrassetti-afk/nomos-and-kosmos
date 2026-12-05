import type { APIRoute } from 'astro';

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const origin = (site ? site.toString() : 'https://interpares.netlify.app').replace(/\/$/, '');

  const body = `User-agent: *
Allow: /
Disallow: /studio
Disallow: /studio/
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import matter from 'gray-matter';

const ALLOWED_LANGS = new Set(['it', 'en']);
const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > 12 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readMarkdownDir(baseDir: string) {
  const items: Array<{ slug: string; lang: 'it' | 'en'; frontmatter: Record<string, any>; body: string }> = [];
  for (const lang of ['it', 'en'] as const) {
    const dir = path.join(baseDir, lang);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const parsed = matter(raw);
      const data = { ...parsed.data };
      if (data.date instanceof Date) data.date = data.date.toISOString().slice(0, 10);
      if (data.updatedDate instanceof Date) data.updatedDate = data.updatedDate.toISOString().slice(0, 10);
      items.push({
        slug: file.replace(/\.md$/i, ''),
        lang,
        frontmatter: data,
        body: parsed.content.trim(),
      });
    }
  }
  return items;
}

function cleanFrontmatter(obj: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    if (k === 'epigraph' && typeof v === 'object') {
      if (!v.quote || !v.author) continue;
      const ep: Record<string, string> = { quote: String(v.quote).trim(), author: String(v.author).trim() };
      if (v.source && String(v.source).trim()) ep.source = String(v.source).trim();
      out[k] = ep;
      continue;
    }
    if (k === 'references' && Array.isArray(v)) {
      out[k] = v
        .filter((r) => r && r.author && r.title)
        .map((r) => {
          const item: Record<string, string> = {
            author: String(r.author).trim(),
            title: String(r.title).trim(),
          };
          if (r.year && String(r.year).trim()) item.year = String(r.year).trim();
          if (r.note && String(r.note).trim()) item.note = String(r.note).trim();
          if (r.url && String(r.url).trim()) item.url = String(r.url).trim();
          if (r.addedDate && String(r.addedDate).trim()) item.addedDate = String(r.addedDate).trim();
          return item;
        });
      continue;
    }
    out[k] = v;
  }
  return out;
}

export function studioApiPlugin(): Plugin {
  return {
    name: 'nomos-studio-local-api',
    configureServer(server) {
      const root = server.config.root || process.cwd();
      const articlesDir = path.join(root, 'src', 'content', 'articles');
      const referencesDir = path.join(root, 'src', 'content', 'references');
      const profilePath = path.join(root, 'src', 'data', 'profile.json');
      const coversDir = path.join(root, 'public', 'images', 'covers');

      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (!urlPath.startsWith('/api/studio/')) {
          return next();
        }

        try {
          if (urlPath === '/api/studio/content' && req.method === 'GET') {
            const articles = readMarkdownDir(articlesDir);
            const references = readMarkdownDir(referencesDir);
            const profile = fs.existsSync(profilePath)
              ? JSON.parse(fs.readFileSync(profilePath, 'utf8'))
              : {};
            const covers = fs.existsSync(coversDir)
              ? fs
                  .readdirSync(coversDir)
                  .filter((f) => ALLOWED_EXTS.has(path.extname(f).toLowerCase()))
                  .map((f) => `/images/covers/${f}`)
              : [];
            return sendJson(res, 200, { articles, references, profile, covers });
          }

          if (urlPath === '/api/studio/article' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const lang = String(payload.lang || 'it');
            if (!ALLOWED_LANGS.has(lang)) return sendJson(res, 400, { error: 'Invalid language' });

            const safeSlug = slugify(String(payload.slug || payload.frontmatter?.title || ''));
            if (!safeSlug) return sendJson(res, 400, { error: 'Slug or title is required' });

            const targetDir = path.join(articlesDir, lang);
            fs.mkdirSync(targetDir, { recursive: true });
            const filePath = path.join(targetDir, `${safeSlug}.md`);

            if (payload.originalSlug && payload.originalLang && ALLOWED_LANGS.has(payload.originalLang)) {
              const oldSlug = slugify(String(payload.originalSlug));
              if (oldSlug && (oldSlug !== safeSlug || payload.originalLang !== lang)) {
                const oldPath = path.join(articlesDir, payload.originalLang, `${oldSlug}.md`);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
              }
            }

            const fm = cleanFrontmatter({
              ...payload.frontmatter,
              lang,
              translationKey: payload.frontmatter?.translationKey || safeSlug,
            });
            const body = String(payload.body || '').trim();
            const fileContent = matter.stringify(body + '\n', fm);
            fs.writeFileSync(filePath, fileContent, 'utf8');
            return sendJson(res, 200, { ok: true, slug: safeSlug, lang });
          }

          if (urlPath === '/api/studio/article' && req.method === 'DELETE') {
            const payload = await readJsonBody(req);
            const lang = String(payload.lang || '');
            const safeSlug = slugify(String(payload.slug || ''));
            if (!ALLOWED_LANGS.has(lang) || !safeSlug) {
              return sendJson(res, 400, { error: 'Invalid article identifier' });
            }
            const filePath = path.join(articlesDir, lang, `${safeSlug}.md`);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            return sendJson(res, 200, { ok: true });
          }

          if (urlPath === '/api/studio/reference' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const lang = String(payload.lang || 'it');
            if (!ALLOWED_LANGS.has(lang)) return sendJson(res, 400, { error: 'Invalid language' });

            const safeSlug = slugify(String(payload.slug || payload.frontmatter?.title || ''));
            if (!safeSlug) return sendJson(res, 400, { error: 'Slug or title is required' });

            const targetDir = path.join(referencesDir, lang);
            fs.mkdirSync(targetDir, { recursive: true });
            const filePath = path.join(targetDir, `${safeSlug}.md`);

            if (payload.originalSlug && payload.originalLang && ALLOWED_LANGS.has(payload.originalLang)) {
              const oldSlug = slugify(String(payload.originalSlug));
              if (oldSlug && (oldSlug !== safeSlug || payload.originalLang !== lang)) {
                const oldPath = path.join(referencesDir, payload.originalLang, `${oldSlug}.md`);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
              }
            }

            const fm = cleanFrontmatter({
              ...payload.frontmatter,
              lang,
              translationKey: payload.frontmatter?.translationKey || safeSlug,
            });
            const body = String(payload.body || '').trim();
            const fileContent = matter.stringify(body + '\n', fm);
            fs.writeFileSync(filePath, fileContent, 'utf8');
            return sendJson(res, 200, { ok: true, slug: safeSlug, lang });
          }

          if (urlPath === '/api/studio/reference' && req.method === 'DELETE') {
            const payload = await readJsonBody(req);
            const lang = String(payload.lang || '');
            const safeSlug = slugify(String(payload.slug || ''));
            if (!ALLOWED_LANGS.has(lang) || !safeSlug) {
              return sendJson(res, 400, { error: 'Invalid reference identifier' });
            }
            const filePath = path.join(referencesDir, lang, `${safeSlug}.md`);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            return sendJson(res, 200, { ok: true });
          }

          if (urlPath === '/api/studio/profile' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            fs.mkdirSync(path.dirname(profilePath), { recursive: true });
            fs.writeFileSync(profilePath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
            return sendJson(res, 200, { ok: true });
          }

          if (urlPath === '/api/studio/upload' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const rawName = String(payload.filename || 'cover.png');
            const ext = path.extname(rawName).toLowerCase();
            if (!ALLOWED_EXTS.has(ext)) {
              return sendJson(res, 400, { error: 'Unsupported image format (use png, jpg, webp, svg)' });
            }
            const base = slugify(path.basename(rawName, ext)) || `cover-${Date.now()}`;
            const safeFile = `${base}${ext}`;
            const dataUrl = String(payload.dataUrl || '');
            const match = dataUrl.match(/^data:[^;]+;base64,(.+)$/);
            if (!match) return sendJson(res, 400, { error: 'Invalid image payload' });

            fs.mkdirSync(coversDir, { recursive: true });
            const buffer = Buffer.from(match[1], 'base64');
            fs.writeFileSync(path.join(coversDir, safeFile), buffer);
            return sendJson(res, 200, { ok: true, url: `/images/covers/${safeFile}` });
          }

          return sendJson(res, 404, { error: 'Unknown studio endpoint' });
        } catch (err: any) {
          return sendJson(res, 500, { error: err?.message || 'Internal Studio error' });
        }
      });
    },
  };
}

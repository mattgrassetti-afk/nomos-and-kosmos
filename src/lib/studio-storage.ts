import matter from 'gray-matter';
import { getEnv, type StudioRuntimeEnv } from '@/lib/studio-auth';
import {
  projectsListSchema,
  referencePayloadSchema,
  siteProfileSchema,
  unifiedArticlePayloadSchema,
  uploadAssetPayloadSchema,
} from '@/lib/studio-schemas';
import type { TopicKey } from '@/lib/taxonomy';

export type StorageMode = 'local' | 'github';

const ALLOWED_LANGS = new Set(['it', 'en']);
const ALLOWED_RASTER_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_DISPLAY_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const ALLOWED_DOC_EXTS = new Set(['.pdf']);
const MAX_UPLOAD_BYTES = Math.floor(4.5 * 1024 * 1024);

async function getNodeFs() {
  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  return { fs: fsMod.default ?? fsMod, path: pathMod.default ?? pathMod };
}

function getExtLower(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

function getBaseWithoutExt(filename: string, ext: string): string {
  const clean = filename.split(/[\\/]/).pop() || filename;
  if (ext && clean.toLowerCase().endsWith(ext.toLowerCase())) {
    return clean.slice(0, clean.length - ext.length);
  }
  return clean;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function getStorageMode(runtimeEnv?: StudioRuntimeEnv): StorageMode {
  if (getEnv('STUDIO_USE_GITHUB', runtimeEnv) === 'true') return 'github';
  if (!import.meta.env.DEV) return 'github';
  return 'local';
}

function getGitHubConfig(runtimeEnv?: StudioRuntimeEnv) {
  const token = getEnv('GITHUB_TOKEN', runtimeEnv);
  const owner = getEnv('GITHUB_OWNER', runtimeEnv) || 'mattgrassetti-afk';
  const repo = getEnv('GITHUB_REPO', runtimeEnv) || 'nomos-and-kosmos';
  const branch = getEnv('GITHUB_BRANCH', runtimeEnv) || 'main';
  if (!token) {
    throw new Error(
      'GITHUB_TOKEN non configurato nelle Environment Variables di Cloudflare Pages. Aggiungilo per abilitare il salvataggio online.'
    );
  }
  return { token, owner, repo, branch };
}

async function ghFetch<T = any>(
  endpoint: string,
  init: RequestInit = {},
  runtimeEnv?: StudioRuntimeEnv
): Promise<T> {
  const { token, owner, repo } = getGitHubConfig(runtimeEnv);
  const url = `https://api.github.com/repos/${owner}/${repo}${endpoint}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'ius-commune-studio',
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(`[studio-github] API ${res.status} on ${endpoint}:`, errText.slice(0, 400));
    throw new Error(`Errore comunicazione GitHub (${res.status}). Verifica permessi e configurazione repository.`);
  }
  return (await res.json()) as T;
}

interface RepoFileChange {
  path: string;
  content?: string;
  encoding?: 'utf-8' | 'base64';
  delete?: boolean;
}

async function commitChangesToGitHub(
  changes: RepoFileChange[],
  message: string,
  runtimeEnv?: StudioRuntimeEnv
): Promise<{ commitSha: string; commitUrl: string }> {
  const { owner, repo, branch } = getGitHubConfig(runtimeEnv);

  const ref = await ghFetch<{ object: { sha: string } }>(
    `/git/ref/heads/${encodeURIComponent(branch)}`,
    {},
    runtimeEnv
  );
  const headCommitSha = ref.object.sha;

  const headCommit = await ghFetch<{ tree: { sha: string } }>(
    `/git/commits/${headCommitSha}`,
    {},
    runtimeEnv
  );
  const baseTreeSha = headCommit.tree.sha;

  const existingTree = await ghFetch<{ tree: Array<{ path: string; type: string }> }>(
    `/git/trees/${baseTreeSha}?recursive=1`,
    {},
    runtimeEnv
  );
  const existingPaths = new Set(existingTree.tree.map((t) => t.path));

  const treeEntries: Array<{ path: string; mode: string; type: string; sha: string | null }> = [];

  for (const change of changes) {
    if (change.delete) {
      if (existingPaths.has(change.path)) {
        treeEntries.push({
          path: change.path,
          mode: '100644',
          type: 'blob',
          sha: null,
        });
      }
      continue;
    }

    const blob = await ghFetch<{ sha: string }>(
      '/git/blobs',
      {
        method: 'POST',
        body: JSON.stringify({
          content: change.content ?? '',
          encoding: change.encoding ?? 'utf-8',
        }),
      },
      runtimeEnv
    );

    treeEntries.push({
      path: change.path,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
    });
  }

  if (treeEntries.length === 0) {
    return {
      commitSha: headCommitSha,
      commitUrl: `https://github.com/${owner}/${repo}/commit/${headCommitSha}`,
    };
  }

  const newTree = await ghFetch<{ sha: string }>(
    '/git/trees',
    {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries,
      }),
    },
    runtimeEnv
  );

  const newCommit = await ghFetch<{ sha: string }>(
    '/git/commits',
    {
      method: 'POST',
      body: JSON.stringify({
        message,
        tree: newTree.sha,
        parents: [headCommitSha],
      }),
    },
    runtimeEnv
  );

  await ghFetch(
    `/git/refs/heads/${encodeURIComponent(branch)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ sha: newCommit.sha, force: false }),
    },
    runtimeEnv
  );

  return {
    commitSha: newCommit.sha,
    commitUrl: `https://github.com/${owner}/${repo}/commit/${newCommit.sha}`,
  };
}

function cleanFrontmatter(obj: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    if (k === 'epigraph' && typeof v === 'object') {
      if (!v.quote || !v.author) continue;
      const ep: Record<string, string> = {
        quote: String(v.quote).trim(),
        author: String(v.author).trim(),
      };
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

function inferTopicsFromLegacy(data: Record<string, any>): TopicKey[] {
  if (Array.isArray(data.topics) && data.topics.length > 0) {
    return data.topics as TopicKey[];
  }
  const out = new Set<TopicKey>();
  switch (data.category) {
    case 'filosofia-del-diritto':
      out.add('filosofia');
      out.add('diritto');
      break;
    case 'filosofia':
      out.add('filosofia');
      break;
    case 'diritto':
      out.add('diritto');
      break;
    case 'sci-fi':
      out.add('fantascienza');
      break;
    case 'fantasy':
      out.add('fantasy');
      break;
  }
  if (out.size === 0) out.add('articoli');
  return Array.from(out);
}

function parseMarkdownItem(slug: string, lang: 'it' | 'en', raw: string) {
  const parsed = matter(raw);
  const data = { ...parsed.data } as Record<string, any>;
  if (data.date instanceof Date) data.date = data.date.toISOString().slice(0, 10);
  if (data.updatedDate instanceof Date) data.updatedDate = data.updatedDate.toISOString().slice(0, 10);
  if (!data.topics && (data.category || data.status)) {
    data.topics = inferTopicsFromLegacy(data);
  }
  return {
    slug,
    lang,
    frontmatter: data,
    body: parsed.content.trim(),
  };
}

async function readLocalMarkdownDir(baseDir: string) {
  const { fs, path } = await getNodeFs();
  const items: Array<{ slug: string; lang: 'it' | 'en'; frontmatter: Record<string, any>; body: string }> = [];
  for (const lang of ['it', 'en'] as const) {
    const dir = path.join(baseDir, lang);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      items.push(parseMarkdownItem(file.replace(/\.md$/i, ''), lang, raw));
    }
  }
  return items;
}

async function applyLocalChanges(changes: RepoFileChange[]) {
  const { fs, path } = await getNodeFs();
  const root = path.resolve(process.cwd());
  for (const ch of changes) {
    const full = path.resolve(root, ...ch.path.split('/'));
    if (full !== root && !full.startsWith(root + path.sep)) {
      throw new Error('Percorso file non consentito.');
    }
    if (ch.delete) {
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } else {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      if (ch.encoding === 'base64') {
        fs.writeFileSync(full, Buffer.from(ch.content || '', 'base64'));
      } else {
        fs.writeFileSync(full, ch.content || '', 'utf8');
      }
    }
  }
}

export async function loadAllStudioContent(runtimeEnv?: StudioRuntimeEnv) {
  const mode = getStorageMode(runtimeEnv);

  if (mode === 'local') {
    const { fs, path } = await getNodeFs();
    const root = process.cwd();
    const articles = await readLocalMarkdownDir(path.join(root, 'src', 'content', 'articles'));
    const references = await readLocalMarkdownDir(path.join(root, 'src', 'content', 'references'));
    const profilePath = path.join(root, 'src', 'data', 'profile.json');
    const projectsPath = path.join(root, 'src', 'data', 'projects.json');
    const profile = fs.existsSync(profilePath) ? JSON.parse(fs.readFileSync(profilePath, 'utf8')) : {};
    const projects = fs.existsSync(projectsPath) ? JSON.parse(fs.readFileSync(projectsPath, 'utf8')) : [];
    const coversDir = path.join(root, 'public', 'images', 'covers');
    const covers = fs.existsSync(coversDir)
      ? fs
          .readdirSync(coversDir)
          .filter((f) => ALLOWED_DISPLAY_IMAGE_EXTS.has(getExtLower(f)))
          .map((f) => `/images/covers/${f}`)
      : [];
    const docsDir = path.join(root, 'public', 'docs', 'projects');
    const docs = fs.existsSync(docsDir)
      ? fs
          .readdirSync(docsDir)
          .filter((f) => ALLOWED_DOC_EXTS.has(getExtLower(f)))
          .map((f) => `/docs/projects/${f}`)
      : [];

    return { mode, articles, references, profile, projects, covers, docs };
  }

  const { branch } = getGitHubConfig(runtimeEnv);
  const ref = await ghFetch<{ object: { sha: string } }>(
    `/git/ref/heads/${encodeURIComponent(branch)}`,
    {},
    runtimeEnv
  );
  const commit = await ghFetch<{ tree: { sha: string } }>(
    `/git/commits/${ref.object.sha}`,
    {},
    runtimeEnv
  );
  const treeResp = await ghFetch<{ tree: Array<{ path: string; sha: string; type: string }> }>(
    `/git/trees/${commit.tree.sha}?recursive=1`,
    {},
    runtimeEnv
  );

  const blobEntries = treeResp.tree.filter((t) => t.type === 'blob');

  const articleNodes = blobEntries.filter((b) => /^src\/content\/articles\/(it|en)\/[^/]+\.md$/.test(b.path));
  const refNodes = blobEntries.filter((b) => /^src\/content\/references\/(it|en)\/[^/]+\.md$/.test(b.path));
  const profileNode = blobEntries.find((b) => b.path === 'src/data/profile.json');
  const projectsNode = blobEntries.find((b) => b.path === 'src/data/projects.json');
  const covers = blobEntries
    .filter((b) => b.path.startsWith('public/images/covers/'))
    .map((b) => '/' + b.path.replace(/^public\//, ''))
    .filter((p) => ALLOWED_DISPLAY_IMAGE_EXTS.has(getExtLower(p)));
  const docs = blobEntries
    .filter((b) => b.path.startsWith('public/docs/projects/'))
    .map((b) => '/' + b.path.replace(/^public\//, ''))
    .filter((p) => ALLOWED_DOC_EXTS.has(getExtLower(p)));

  const fetchBlobUtf8 = async (sha: string) => {
    const blob = await ghFetch<{ content: string; encoding: string }>(
      `/git/blobs/${sha}`,
      {},
      runtimeEnv
    );
    return Buffer.from(blob.content.replace(/\n/g, ''), 'base64').toString('utf8');
  };

  const [articles, references, profileRaw, projectsRaw] = await Promise.all([
    Promise.all(
      articleNodes.map(async (node) => {
        const match = node.path.match(/^src\/content\/articles\/(it|en)\/([^/]+)\.md$/);
        const lang = (match?.[1] || 'it') as 'it' | 'en';
        const slug = match?.[2] || 'untitled';
        const raw = await fetchBlobUtf8(node.sha);
        return parseMarkdownItem(slug, lang, raw);
      })
    ),
    Promise.all(
      refNodes.map(async (node) => {
        const match = node.path.match(/^src\/content\/references\/(it|en)\/([^/]+)\.md$/);
        const lang = (match?.[1] || 'it') as 'it' | 'en';
        const slug = match?.[2] || 'untitled';
        const raw = await fetchBlobUtf8(node.sha);
        return parseMarkdownItem(slug, lang, raw);
      })
    ),
    profileNode ? fetchBlobUtf8(profileNode.sha) : Promise.resolve('{}'),
    projectsNode ? fetchBlobUtf8(projectsNode.sha) : Promise.resolve('[]'),
  ]);

  return {
    mode,
    articles,
    references,
    profile: JSON.parse(profileRaw || '{}'),
    projects: JSON.parse(projectsRaw || '[]'),
    covers,
    docs,
  };
}

export async function saveUnifiedArticle(rawPayload: unknown, runtimeEnv?: StudioRuntimeEnv) {
  const parsed = unifiedArticlePayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Dati articolo non validi.');
  }
  const payload = parsed.data;
  const langsToWrite: Array<'it' | 'en'> =
    payload.mode === 'both' ? ['it', 'en'] : [payload.mode];

  const changes: RepoFileChange[] = [];
  const savedSlugs: { it?: string; en?: string } = {};

  const firstLang = langsToWrite[0];
  const firstData = payload[firstLang];
  const translationKey =
    slugify(payload.translationKey || firstData?.slug || firstData?.title || '') ||
    `article-${Date.now()}`;

  for (const lang of ['it', 'en'] as const) {
    const oldSlug = payload.originalSlugs?.[lang] ? slugify(payload.originalSlugs[lang]!) : undefined;

    if (!langsToWrite.includes(lang)) {
      if (oldSlug) {
        changes.push({ path: `src/content/articles/${lang}/${oldSlug}.md`, delete: true });
      }
      continue;
    }

    const localized = payload[lang];
    if (!localized || !localized.title?.trim()) {
      throw new Error(`Inserisci il titolo per la versione ${lang.toUpperCase()}.`);
    }
    if (!localized.abstract?.trim()) {
      throw new Error(`Inserisci l'abstract per la versione ${lang.toUpperCase()}.`);
    }

    const safeSlug = slugify(localized.slug || localized.title);
    if (!safeSlug) {
      throw new Error(`Slug non valido per la versione ${lang.toUpperCase()}.`);
    }

    if (oldSlug && oldSlug !== safeSlug) {
      changes.push({ path: `src/content/articles/${lang}/${oldSlug}.md`, delete: true });
    }

    const fm = cleanFrontmatter({
      title: localized.title.trim(),
      subtitle: localized.subtitle?.trim() || undefined,
      lang,
      translationKey,
      date: payload.shared.date,
      updatedDate: payload.shared.updatedDate || undefined,
      topics: payload.shared.topics,
      status: payload.shared.status,
      draft: Boolean(payload.shared.draft),
      featured: Boolean(payload.shared.featured),
      abstract: localized.abstract.trim(),
      coverImage: payload.shared.coverImage || undefined,
      coverCaption: localized.coverCaption?.trim() || undefined,
      epigraph: localized.epigraph,
      tags: payload.shared.tags || [],
      references: payload.shared.references || [],
    });

    const content = matter.stringify((localized.body || '').trim() + '\n', fm);
    changes.push({
      path: `src/content/articles/${lang}/${safeSlug}.md`,
      content,
      encoding: 'utf-8',
    });
    savedSlugs[lang] = safeSlug;
  }

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode, translationKey, slugs: savedSlugs };
  }

  const label = payload.it?.title || payload.en?.title || translationKey;
  const commit = await commitChangesToGitHub(
    changes,
    `studio: save article "${label}" (${payload.mode}${payload.shared.draft ? ', draft' : ''})`,
    runtimeEnv
  );
  return { ok: true, mode: storageMode, translationKey, slugs: savedSlugs, ...commit };
}

export async function deleteUnifiedArticle(
  slugs: { it?: string; en?: string },
  runtimeEnv?: StudioRuntimeEnv
) {
  const changes: RepoFileChange[] = [];
  for (const lang of ['it', 'en'] as const) {
    const s = slugs[lang] ? slugify(slugs[lang]!) : '';
    if (s) {
      changes.push({ path: `src/content/articles/${lang}/${s}.md`, delete: true });
    }
  }
  if (changes.length === 0) throw new Error('Nessun articolo da eliminare.');

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: delete article (${slugs.it || slugs.en})`,
    runtimeEnv
  );
  return { ok: true, mode: storageMode, ...commit };
}

export async function saveReferenceEntry(rawPayload: unknown, runtimeEnv?: StudioRuntimeEnv) {
  const parsed = referencePayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Dati scheda Biblioteca non validi.');
  }
  const payload = parsed.data;
  if (!ALLOWED_LANGS.has(payload.lang)) throw new Error('Lingua non valida');

  const safeSlug = slugify(payload.slug || payload.frontmatter.title);
  if (!safeSlug) throw new Error('Titolo o slug obbligatorio');

  const changes: RepoFileChange[] = [];
  if (payload.originalSlug && payload.originalLang && ALLOWED_LANGS.has(payload.originalLang)) {
    const oldSlug = slugify(payload.originalSlug);
    if (oldSlug && (oldSlug !== safeSlug || payload.originalLang !== payload.lang)) {
      changes.push({
        path: `src/content/references/${payload.originalLang}/${oldSlug}.md`,
        delete: true,
      });
    }
  }

  const fm = cleanFrontmatter({
    title: payload.frontmatter.title,
    author: payload.frontmatter.author,
    year: payload.frontmatter.year,
    lang: payload.lang,
    translationKey: slugify(payload.frontmatter.translationKey || '') || safeSlug,
    kind: payload.frontmatter.kind,
    domain: payload.frontmatter.domain,
    publisher: payload.frontmatter.publisher || undefined,
    identifier: payload.frontmatter.identifier || undefined,
    keyQuote: payload.frontmatter.keyQuote || undefined,
    summary: payload.frontmatter.summary,
    tags: payload.frontmatter.tags || [],
  });
  const content = matter.stringify((payload.body || '').trim() + '\n', fm);
  changes.push({
    path: `src/content/references/${payload.lang}/${safeSlug}.md`,
    content,
    encoding: 'utf-8',
  });

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode, slug: safeSlug, lang: payload.lang };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: save library record "${payload.frontmatter.title}" (${payload.lang})`,
    runtimeEnv
  );
  return { ok: true, mode: storageMode, slug: safeSlug, lang: payload.lang, ...commit };
}

export async function deleteReferenceEntry(
  lang: string,
  slug: string,
  runtimeEnv?: StudioRuntimeEnv
) {
  const safeSlug = slugify(slug);
  if (!ALLOWED_LANGS.has(lang) || !safeSlug) throw new Error('Scheda non valida');
  const changes: RepoFileChange[] = [
    { path: `src/content/references/${lang}/${safeSlug}.md`, delete: true },
  ];

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: delete library record (${lang}/${safeSlug})`,
    runtimeEnv
  );
  return { ok: true, mode: storageMode, ...commit };
}

export async function saveProfileData(rawProfile: unknown, runtimeEnv?: StudioRuntimeEnv) {
  const parsed = siteProfileSchema.safeParse(rawProfile);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Dati profilo non validi.');
  }

  const changes: RepoFileChange[] = [
    {
      path: 'src/data/profile.json',
      content: JSON.stringify(parsed.data, null, 2) + '\n',
      encoding: 'utf-8',
    },
  ];

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode };
  }

  const commit = await commitChangesToGitHub(
    changes,
    'studio: update profile and doctoral research',
    runtimeEnv
  );
  return { ok: true, mode: storageMode, ...commit };
}

export async function saveProjectsData(rawProjects: unknown, runtimeEnv?: StudioRuntimeEnv) {
  const parsed = projectsListSchema.safeParse(rawProjects);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Dati progetti non validi.');
  }

  // Normalize slugs & validate active languages
  const normalized = parsed.data.map((proj) => {
    const copy = structuredClone(proj);
    const langs: Array<'it' | 'en'> =
      copy.mode === 'both' ? ['it', 'en'] : [copy.mode];
    for (const l of langs) {
      if (!copy[l].title?.trim()) {
        throw new Error(`Inserisci il titolo (${l.toUpperCase()}) per il progetto "${copy.id}".`);
      }
      copy[l].slug = slugify(copy[l].slug || copy[l].title) || slugify(copy.id) || `progetto-${Date.now()}`;
    }
    return copy;
  });

  const changes: RepoFileChange[] = [
    {
      path: 'src/data/projects.json',
      content: JSON.stringify(normalized, null, 2) + '\n',
      encoding: 'utf-8',
    },
  ];

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode, projects: normalized };
  }

  const commit = await commitChangesToGitHub(
    changes,
    'studio: update research projects',
    runtimeEnv
  );
  return { ok: true, mode: storageMode, projects: normalized, ...commit };
}

function matchesMagicBytes(ext: string, mime: string, buf: Buffer): boolean {
  if (ext === '.png') {
    return (
      mime === 'image/png' &&
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return (
      (mime === 'image/jpeg' || mime === 'image/jpg') &&
      buf.length >= 3 &&
      buf[0] === 0xff &&
      buf[1] === 0xd8 &&
      buf[2] === 0xff
    );
  }
  if (ext === '.webp') {
    return (
      mime === 'image/webp' &&
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === '.pdf') {
    return (
      mime === 'application/pdf' &&
      buf.length >= 5 &&
      buf.subarray(0, 5).toString('ascii') === '%PDF-'
    );
  }
  return false;
}

export async function saveUploadedAsset(
  rawParams: unknown,
  runtimeEnv?: StudioRuntimeEnv
) {
  const parsed = uploadAssetPayloadSchema.safeParse(rawParams);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Payload file non valido.');
  }

  const { filename, dataUrl, folder } = parsed.data;
  const ext = getExtLower(filename);

  if (folder === 'docs') {
    if (!ALLOWED_DOC_EXTS.has(ext)) {
      throw new Error('Formato documento non consentito: usa esclusivamente file PDF (.pdf).');
    }
  } else {
    if (!ALLOWED_RASTER_EXTS.has(ext)) {
      throw new Error(
        'Formato immagine non consentito: usa esclusivamente PNG, JPG o WebP (upload SVG disabilitato per sicurezza).'
      );
    }
  }

  const match = dataUrl.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw new Error('Formato data-URL base64 non valido.');
  }

  const declaredMime = match[1].toLowerCase();
  const rawBase64 = match[2];
  const buffer = Buffer.from(rawBase64, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('File troppo grande o vuoto (dimensione massima 4,5 MB).');
  }

  if (!matchesMagicBytes(ext, declaredMime, buffer)) {
    throw new Error('Il contenuto binario del file non corrisponde al formato dichiarato.');
  }

  const base = slugify(getBaseWithoutExt(filename, ext)) || `file-${Date.now()}`;
  const safeFile = `${base}-${Date.now().toString(36).slice(-4)}${ext}`;

  const repoPath =
    folder === 'docs'
      ? `public/docs/projects/${safeFile}`
      : `public/images/${folder}/${safeFile}`;
  const publicUrl =
    folder === 'docs'
      ? `/docs/projects/${safeFile}`
      : `/images/${folder}/${safeFile}`;

  const changes: RepoFileChange[] = [
    {
      path: repoPath,
      content: rawBase64,
      encoding: 'base64',
    },
  ];

  const storageMode = getStorageMode(runtimeEnv);
  if (storageMode === 'local') {
    await applyLocalChanges(changes);
    return { ok: true, mode: storageMode, url: publicUrl, filename: safeFile };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: upload ${folder === 'docs' ? 'document' : 'image'} ${safeFile}`,
    runtimeEnv
  );
  return { ok: true, mode: storageMode, url: publicUrl, filename: safeFile, ...commit };
}

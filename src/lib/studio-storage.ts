import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { getEnv } from '@/lib/studio-auth';

export type StorageMode = 'local' | 'github';

const ALLOWED_LANGS = new Set(['it', 'en']);
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function getStorageMode(): StorageMode {
  if (getEnv('STUDIO_USE_GITHUB') === 'true') return 'github';
  if (!import.meta.env.DEV) return 'github';
  return 'local';
}

function getGitHubConfig() {
  const token = getEnv('GITHUB_TOKEN');
  const owner = getEnv('GITHUB_OWNER') || 'mattgrassetti-afk';
  const repo = getEnv('GITHUB_REPO') || 'nomos-and-kosmos';
  const branch = getEnv('GITHUB_BRANCH') || 'main';
  if (!token) {
    throw new Error(
      'GITHUB_TOKEN non configurato nelle Environment Variables di Netlify. Aggiungilo per abilitare il salvataggio online.'
    );
  }
  return { token, owner, repo, branch };
}

async function ghFetch<T = any>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const { token, owner, repo } = getGitHubConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}${endpoint}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status}: ${errText.slice(0, 220)}`);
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
  message: string
): Promise<{ commitSha: string; commitUrl: string }> {
  const { owner, repo, branch } = getGitHubConfig();

  const ref = await ghFetch<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(branch)}`);
  const headCommitSha = ref.object.sha;

  const headCommit = await ghFetch<{ tree: { sha: string } }>(`/git/commits/${headCommitSha}`);
  const baseTreeSha = headCommit.tree.sha;

  const existingTree = await ghFetch<{ tree: Array<{ path: string; type: string }> }>(
    `/git/trees/${baseTreeSha}?recursive=1`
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

    const blob = await ghFetch<{ sha: string }>('/git/blobs', {
      method: 'POST',
      body: JSON.stringify({
        content: change.content ?? '',
        encoding: change.encoding ?? 'utf-8',
      }),
    });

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

  const newTree = await ghFetch<{ sha: string }>('/git/trees', {
    method: 'POST',
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries,
    }),
  });

  const newCommit = await ghFetch<{ sha: string }>('/git/commits', {
    method: 'POST',
    body: JSON.stringify({
      message,
      tree: newTree.sha,
      parents: [headCommitSha],
    }),
  });

  await ghFetch(`/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: newCommit.sha, force: false }),
  });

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

function parseMarkdownItem(slug: string, lang: 'it' | 'en', raw: string) {
  const parsed = matter(raw);
  const data = { ...parsed.data };
  if (data.date instanceof Date) data.date = data.date.toISOString().slice(0, 10);
  if (data.updatedDate instanceof Date) data.updatedDate = data.updatedDate.toISOString().slice(0, 10);
  return {
    slug,
    lang,
    frontmatter: data,
    body: parsed.content.trim(),
  };
}

function readLocalMarkdownDir(baseDir: string) {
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

export async function loadAllStudioContent() {
  const mode = getStorageMode();

  if (mode === 'local') {
    const root = process.cwd();
    const articles = readLocalMarkdownDir(path.join(root, 'src', 'content', 'articles'));
    const references = readLocalMarkdownDir(path.join(root, 'src', 'content', 'references'));
    const profilePath = path.join(root, 'src', 'data', 'profile.json');
    const profile = fs.existsSync(profilePath) ? JSON.parse(fs.readFileSync(profilePath, 'utf8')) : {};
    const coversDir = path.join(root, 'public', 'images', 'covers');
    const covers = fs.existsSync(coversDir)
      ? fs
          .readdirSync(coversDir)
          .filter((f) => ALLOWED_IMAGE_EXTS.has(path.extname(f).toLowerCase()))
          .map((f) => `/images/covers/${f}`)
      : [];
    return { mode, articles, references, profile, covers };
  }

  const { branch } = getGitHubConfig();
  const ref = await ghFetch<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(branch)}`);
  const commit = await ghFetch<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
  const treeResp = await ghFetch<{ tree: Array<{ path: string; sha: string; type: string }> }>(
    `/git/trees/${commit.tree.sha}?recursive=1`
  );

  const blobEntries = treeResp.tree.filter((t) => t.type === 'blob');

  const articleNodes = blobEntries.filter((b) => /^src\/content\/articles\/(it|en)\/[^/]+\.md$/.test(b.path));
  const refNodes = blobEntries.filter((b) => /^src\/content\/references\/(it|en)\/[^/]+\.md$/.test(b.path));
  const profileNode = blobEntries.find((b) => b.path === 'src/data/profile.json');
  const covers = blobEntries
    .filter((b) => b.path.startsWith('public/images/covers/'))
    .map((b) => '/' + b.path.replace(/^public\//, ''))
    .filter((p) => ALLOWED_IMAGE_EXTS.has(path.extname(p).toLowerCase()));

  const fetchBlobUtf8 = async (sha: string) => {
    const blob = await ghFetch<{ content: string; encoding: string }>(`/git/blobs/${sha}`);
    return Buffer.from(blob.content.replace(/\n/g, ''), 'base64').toString('utf8');
  };

  const [articles, references, profileRaw] = await Promise.all([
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
  ]);

  return {
    mode,
    articles,
    references,
    profile: JSON.parse(profileRaw || '{}'),
    covers,
  };
}

export interface UnifiedArticlePayload {
  mode: 'it' | 'en' | 'both';
  translationKey: string;
  originalSlugs?: { it?: string; en?: string };
  shared: {
    date: string;
    updatedDate?: string;
    category: 'filosofia-del-diritto' | 'filosofia' | 'diritto' | 'sci-fi' | 'fantasy';
    status: 'frammento' | 'indagine' | 'saggio';
    draft: boolean;
    featured: boolean;
    coverImage?: string;
    tags: string[];
    references: Array<{
      author: string;
      title: string;
      year?: string;
      note?: string;
      url?: string;
      addedDate?: string;
    }>;
  };
  it?: {
    slug: string;
    title: string;
    subtitle?: string;
    abstract: string;
    coverCaption?: string;
    epigraph?: { quote: string; author: string; source?: string };
    body: string;
  };
  en?: {
    slug: string;
    title: string;
    subtitle?: string;
    abstract: string;
    coverCaption?: string;
    epigraph?: { quote: string; author: string; source?: string };
    body: string;
  };
}

function applyLocalChanges(changes: RepoFileChange[]) {
  const root = process.cwd();
  for (const ch of changes) {
    const full = path.join(root, ...ch.path.split('/'));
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

export async function saveUnifiedArticle(payload: UnifiedArticlePayload) {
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
      category: payload.shared.category,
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

  const storageMode = getStorageMode();
  if (storageMode === 'local') {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode, translationKey, slugs: savedSlugs };
  }

  const label = payload.it?.title || payload.en?.title || translationKey;
  const commit = await commitChangesToGitHub(
    changes,
    `studio: save article "${label}" (${payload.mode}${payload.shared.draft ? ', draft' : ''})`
  );
  return { ok: true, mode: storageMode, translationKey, slugs: savedSlugs, ...commit };
}

export async function deleteUnifiedArticle(slugs: { it?: string; en?: string }) {
  const changes: RepoFileChange[] = [];
  for (const lang of ['it', 'en'] as const) {
    const s = slugs[lang] ? slugify(slugs[lang]!) : '';
    if (s) {
      changes.push({ path: `src/content/articles/${lang}/${s}.md`, delete: true });
    }
  }
  if (changes.length === 0) throw new Error('Nessun articolo da eliminare.');

  const storageMode = getStorageMode();
  if (storageMode === 'local') {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: delete article (${slugs.it || slugs.en})`
  );
  return { ok: true, mode: storageMode, ...commit };
}

export async function saveReferenceEntry(payload: {
  slug: string;
  lang: 'it' | 'en';
  originalSlug?: string;
  originalLang?: 'it' | 'en';
  frontmatter: Record<string, any>;
  body: string;
}) {
  if (!ALLOWED_LANGS.has(payload.lang)) throw new Error('Lingua non valida');
  const safeSlug = slugify(payload.slug || payload.frontmatter?.title || '');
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
    ...payload.frontmatter,
    lang: payload.lang,
    translationKey: payload.frontmatter?.translationKey || safeSlug,
  });
  const content = matter.stringify((payload.body || '').trim() + '\n', fm);
  changes.push({
    path: `src/content/references/${payload.lang}/${safeSlug}.md`,
    content,
    encoding: 'utf-8',
  });

  const storageMode = getStorageMode();
  if (storageMode === 'local') {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode, slug: safeSlug, lang: payload.lang };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: save library record "${payload.frontmatter?.title || safeSlug}" (${payload.lang})`
  );
  return { ok: true, mode: storageMode, slug: safeSlug, lang: payload.lang, ...commit };
}

export async function deleteReferenceEntry(lang: string, slug: string) {
  const safeSlug = slugify(slug);
  if (!ALLOWED_LANGS.has(lang) || !safeSlug) throw new Error('Scheda non valida');
  const changes: RepoFileChange[] = [
    { path: `src/content/references/${lang}/${safeSlug}.md`, delete: true },
  ];

  const storageMode = getStorageMode();
  if (storageMode === 'local') {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode };
  }

  const commit = await commitChangesToGitHub(changes, `studio: delete library record (${lang}/${safeSlug})`);
  return { ok: true, mode: storageMode, ...commit };
}

export async function saveProfileData(profile: Record<string, any>) {
  const changes: RepoFileChange[] = [
    {
      path: 'src/data/profile.json',
      content: JSON.stringify(profile, null, 2) + '\n',
      encoding: 'utf-8',
    },
  ];

  const storageMode = getStorageMode();
  if (storageMode === 'local') {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode };
  }

  const commit = await commitChangesToGitHub(changes, 'studio: update profile and doctoral research');
  return { ok: true, mode: storageMode, ...commit };
}

export async function saveUploadedImage(params: {
  filename: string;
  dataUrl: string;
  folder?: 'covers' | 'uploads';
}) {
  const folder = params.folder === 'uploads' ? 'uploads' : 'covers';
  const ext = path.extname(params.filename || 'image.png').toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    throw new Error('Formato immagine non supportato (usa png, jpg, webp, svg)');
  }
  const base = slugify(path.basename(params.filename || 'image', ext)) || `img-${Date.now()}`;
  const safeFile = `${base}-${Date.now().toString(36).slice(-4)}${ext}`;
  const match = String(params.dataUrl || '').match(/^data:[^;]+;base64,(.+)$/);
  if (!match) throw new Error('Payload immagine non valido');

  const rawBase64 = match[1];
  const byteSize = Math.ceil((rawBase64.length * 3) / 4);
  if (byteSize > 8 * 1024 * 1024) {
    throw new Error('Immagine troppo grande (massimo 8 MB)');
  }

  const repoPath = `public/images/${folder}/${safeFile}`;
  const publicUrl = `/images/${folder}/${safeFile}`;
  const changes: RepoFileChange[] = [
    {
      path: repoPath,
      content: rawBase64,
      encoding: 'base64',
    },
  ];

  const storageMode = getStorageMode();
  if (storageMode === 'local') {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode, url: publicUrl };
  }

  const commit = await commitChangesToGitHub(changes, `studio: upload image ${safeFile}`);
  return { ok: true, mode: storageMode, url: publicUrl, ...commit };
}

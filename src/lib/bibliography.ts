import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '@/i18n/translations';
import {
  getArticleTopics,
  getArticleUrl,
  getReferenceUrl,
  getSlugFromId,
} from '@/lib/content-helpers';
import type { TopicKey } from '@/lib/taxonomy';
import { safeExternalUrl } from '@/lib/url-safety';

export interface BibliographyCitation {
  articleTitle: string;
  articleUrl: string;
  articleDate: string;
  note?: string;
  addedDate?: string;
}

export interface BibliographyReadingNote {
  slug: string;
  url: string;
  summary: string;
  kind: string;
  publisher?: string;
  identifier?: string;
}

export interface BibliographyEntry {
  id: string;
  author: string;
  title: string;
  year?: string;
  url?: string;
  topics: TopicKey[];
  citations: BibliographyCitation[];
  readingNote?: BibliographyReadingNote;
}

function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLastName(author: string): string {
  const parts = normalizeStr(author).split(' ').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

function makeBibKey(author: string, title: string): string {
  return `${normalizeStr(author)}::${normalizeStr(title)}`;
}

function findMatchingReadingNote(
  author: string,
  title: string,
  refEntries: CollectionEntry<'references'>[]
): CollectionEntry<'references'> | undefined {
  const normTitle = normalizeStr(title);
  const normAuthor = normalizeStr(author);
  const lastName = getLastName(author);

  return refEntries.find((entry) => {
    const rAuthor = normalizeStr(entry.data.author);
    const rLast = getLastName(entry.data.author);
    const authorMatch =
      rAuthor === normAuthor || (lastName.length >= 3 && rLast === lastName);
    if (!authorMatch) return false;

    const rTitle = normalizeStr(entry.data.title);
    if (rTitle === normTitle) return true;
    if (rTitle.includes(normTitle) || normTitle.includes(rTitle)) return true;

    const wordsA = new Set(normTitle.split(' ').filter((w) => w.length >= 4));
    const wordsB = new Set(rTitle.split(' ').filter((w) => w.length >= 4));
    if (wordsA.size === 0 || wordsB.size === 0) return false;
    let overlap = 0;
    for (const w of wordsA) {
      if (wordsB.has(w)) overlap++;
    }
    return overlap >= Math.min(2, Math.min(wordsA.size, wordsB.size));
  });
}

export async function getSiteBibliography(lang: Lang): Promise<BibliographyEntry[]> {
  const [articles, refEntries] = await Promise.all([
    getCollection('articles', ({ data }) => data.lang === lang && !data.draft),
    getCollection('references', ({ data }) => data.lang === lang),
  ]);

  const sortedArticles = [...articles].sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );

  const map = new Map<
    string,
    {
      author: string;
      title: string;
      year?: string;
      url?: string;
      topics: Set<TopicKey>;
      citations: BibliographyCitation[];
    }
  >();

  for (const article of sortedArticles) {
    const slug = getSlugFromId(article.id);
    const articleUrl = getArticleUrl(lang, slug);
    const articleTopics = getArticleTopics(article);
    const articleDate = article.data.date.toISOString().slice(0, 10);

    for (const ref of article.data.references ?? []) {
      const author = ref.author?.trim();
      const title = ref.title?.trim();
      if (!author || !title) continue;

      const key = makeBibKey(author, title);
      let bucket = map.get(key);
      if (!bucket) {
        bucket = {
          author,
          title,
          year: ref.year?.trim() || undefined,
          url: safeExternalUrl(ref.url),
          topics: new Set<TopicKey>(),
          citations: [],
        };
        map.set(key, bucket);
      } else {
        if (!bucket.year && ref.year?.trim()) bucket.year = ref.year.trim();
        if (!bucket.url) bucket.url = safeExternalUrl(ref.url);
      }

      for (const t of articleTopics) bucket.topics.add(t);

      bucket.citations.push({
        articleTitle: article.data.title,
        articleUrl,
        articleDate,
        note: ref.note?.trim() || undefined,
        addedDate: ref.addedDate?.trim() || undefined,
      });
    }
  }

  const out: BibliographyEntry[] = [];
  for (const [key, item] of map.entries()) {
    const matchedRef = findMatchingReadingNote(item.author, item.title, refEntries);
    const refSlug = matchedRef ? getSlugFromId(matchedRef.id) : undefined;
    out.push({
      id: normalizeStr(key).replace(/\s+/g, '-').slice(0, 80),
      author: item.author,
      title: item.title,
      year: item.year || matchedRef?.data.year,
      url: item.url,
      topics: Array.from(item.topics),
      citations: item.citations,
      readingNote: matchedRef && refSlug
        ? {
            slug: refSlug,
            url: getReferenceUrl(lang, refSlug),
            summary: matchedRef.data.summary,
            kind: matchedRef.data.kind,
            publisher: matchedRef.data.publisher,
            identifier: matchedRef.data.identifier,
          }
        : undefined,
    });
  }

  return out.sort((a, b) => {
    const byAuthor = a.author.localeCompare(b.author);
    return byAuthor !== 0 ? byAuthor : a.title.localeCompare(b.title);
  });
}

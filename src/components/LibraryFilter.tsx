import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search, X } from 'lucide-react';
import type { BibliographyEntry } from '@/lib/bibliography';

interface LibraryFilterProps {
  items: Array<
    BibliographyEntry & {
      topicLabels: Array<{ key: string; label: string; accent: string }>;
    }
  >;
  topics: Array<{ key: string; label: string; accent: string }>;
  labels: {
    searchPlaceholder: string;
    allTopics: string;
    withNotesOnly: string;
    resultsCount: string;
    citedInLabel: string;
    openReadingNote: string;
    openSourceUrl: string;
    empty: string;
    reset: string;
  };
}

export default function LibraryFilter({
  items,
  topics,
  labels,
}: LibraryFilterProps) {
  const [query, setQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState('all');
  const [withNotesOnly, setWithNotesOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTopic !== 'all' && !item.topics.includes(activeTopic as any)) return false;
      if (withNotesOnly && !item.readingNote) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.author,
        item.year ?? '',
        item.readingNote?.summary ?? '',
        ...item.citations.map((c) => `${c.articleTitle} ${c.note ?? ''}`),
        ...item.topicLabels.map((t) => t.label),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query, activeTopic, withNotesOnly]);

  const hasFilters = query.trim() !== '' || activeTopic !== 'all' || withNotesOnly;

  return (
    <div className="space-y-8">
      <div
        className="border p-4 sm:p-5 space-y-4"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--ink-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={labels.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--ink-muted)' }}
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer font-mono-meta text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
              <input
                type="checkbox"
                checked={withNotesOnly}
                onChange={(e) => setWithNotesOnly(e.target.checked)}
              />
              <span>{labels.withNotesOnly}</span>
            </label>

            <span className="font-mono-meta text-xs px-2" style={{ color: 'var(--ink-muted)' }}>
              {filtered.length} {labels.resultsCount}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => setActiveTopic('all')}
            className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
            style={{
              borderColor: activeTopic === 'all' ? 'var(--accent-gold)' : 'var(--border-subtle)',
              backgroundColor: activeTopic === 'all' ? 'var(--accent-gold-soft)' : 'transparent',
              color: activeTopic === 'all' ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
            }}
          >
            {labels.allTopics}
          </button>
          {topics.map((tp) => (
            <button
              key={tp.key}
              type="button"
              onClick={() => setActiveTopic(tp.key)}
              className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
              style={{
                borderColor: activeTopic === tp.key ? 'var(--accent-gold)' : 'var(--border-subtle)',
                backgroundColor: activeTopic === tp.key ? 'var(--accent-gold-soft)' : 'transparent',
                color: activeTopic === tp.key ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: tp.accent }} />
              {tp.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="border p-12 text-center space-y-4"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <p className="font-prose text-lg" style={{ color: 'var(--ink-secondary)' }}>
            {labels.empty}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveTopic('all');
                setWithNotesOnly(false);
              }}
              className="cursor-pointer font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border"
              style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
            >
              {labels.reset}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="border p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors hover:border-[var(--border-strong)]"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div className="space-y-3">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 font-mono-meta text-[11px] uppercase tracking-[0.14em] pb-3 border-b"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.topicLabels.map((tp, idx) => (
                      <span key={tp.key} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <span style={{ color: 'var(--ink-muted)' }}>·</span>}
                        <span style={{ color: tp.accent }}>{tp.label}</span>
                      </span>
                    ))}
                  </div>
                  {item.year && <span style={{ color: 'var(--ink-muted)' }}>{item.year}</span>}
                </div>

                <p className="font-mono-meta text-xs uppercase tracking-[0.1em]" style={{ color: 'var(--ink-secondary)' }}>
                  {item.author}
                </p>

                <h2 className="font-display text-2xl font-medium leading-snug" style={{ color: 'var(--ink-primary)' }}>
                  {item.readingNote ? (
                    <a href={item.readingNote.url} className="hover:text-[var(--accent-gold-bright)] transition-colors">
                      {item.title}
                    </a>
                  ) : (
                    item.title
                  )}
                </h2>

                {item.readingNote?.summary && (
                  <p className="font-prose text-[0.95rem] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {item.readingNote.summary}
                  </p>
                )}

                {/* Citing Articles */}
                <div
                  className="pt-3 border-t space-y-2"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                    {labels.citedInLabel} ({item.citations.length})
                  </div>
                  <ul className="space-y-2">
                    {item.citations.map((cit, idx) => (
                      <li key={`${cit.articleUrl}-${idx}`} className="text-sm space-y-0.5">
                        <a
                          href={cit.articleUrl}
                          className="font-prose hover:underline block"
                          style={{ color: 'var(--ink-primary)' }}
                        >
                          ↳ {cit.articleTitle}
                        </a>
                        {cit.note && (
                          <p className="font-prose text-xs italic pl-3" style={{ color: 'var(--ink-muted)' }}>
                            «{cit.note}»
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {(item.readingNote || item.url) && (
                <div
                  className="pt-4 border-t flex flex-wrap items-center justify-between gap-3 font-mono-meta text-[11px]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {item.readingNote ? (
                    <a
                      href={item.readingNote.url}
                      className="inline-flex items-center gap-1.5 uppercase tracking-[0.14em]"
                      style={{ color: 'var(--accent-gold)' }}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {labels.openReadingNote} →
                    </a>
                  ) : (
                    <span />
                  )}
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline underline-offset-4"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <span>{labels.openSourceUrl}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

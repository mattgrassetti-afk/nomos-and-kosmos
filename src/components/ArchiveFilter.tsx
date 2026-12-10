import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';

export interface FilterableArticleItem {
  slug: string;
  href: string;
  title: string;
  subtitle?: string;
  abstract: string;
  topics: Array<{ key: string; label: string; accent: string }>;
  primaryAccent: string;
  status: string;
  statusLabel: string;
  dateFormatted: string;
  readingTime: number;
  readingTimeLabel: string;
  readEssayLabel: string;
  coverImage?: string;
  tags: string[];
}

interface ArchiveFilterProps {
  items: FilterableArticleItem[];
  topics: Array<{ key: string; label: string; accent: string }>;
  statuses: Array<{ key: string; label: string }>;
  labels: {
    searchPlaceholder: string;
    allTopics: string;
    allStatuses: string;
    resultsCount: string;
    multiHint: string;
    empty: string;
    reset: string;
  };
}

export default function ArchiveFilter({
  items,
  topics,
  statuses,
  labels,
}: ArchiveFilterProps) {
  const [query, setQuery] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [activeStatus, setActiveStatus] = useState<string>('all');

  const toggleTopic = (key: string) => {
    setSelectedTopics((prev) =>
      prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedTopics.length > 0) {
        const itemTopicKeys = item.topics.map((t) => t.key);
        const matchesAll = selectedTopics.every((t) => itemTopicKeys.includes(t));
        if (!matchesAll) return false;
      }
      if (activeStatus !== 'all' && item.status !== activeStatus) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.subtitle ?? '',
        item.abstract,
        ...item.topics.map((t) => t.label),
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query, selectedTopics, activeStatus]);

  const hasFilters =
    query.trim() !== '' || selectedTopics.length > 0 || activeStatus !== 'all';

  return (
    <div className="space-y-8">
      {/* Filter toolbar */}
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
              className="w-full pl-9 pr-8 py-2 text-sm border outline-none transition-colors"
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

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeStatus}
              onChange={(e) => setActiveStatus(e.target.value)}
              className="cursor-pointer font-mono-meta text-xs uppercase tracking-[0.1em] px-3 py-2 border outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-secondary)',
              }}
            >
              <option value="all">{labels.allStatuses}</option>
              {statuses.map((st) => (
                <option key={st.key} value={st.key}>
                  {st.label}
                </option>
              ))}
            </select>

            <span
              className="font-mono-meta text-xs px-2"
              style={{ color: 'var(--ink-muted)' }}
            >
              {filtered.length} {labels.resultsCount}
            </span>
          </div>
        </div>

        {/* Multi-select 7 Topic Pills */}
        <div
          className="space-y-2 pt-3 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="font-mono-meta text-[10px] uppercase tracking-[0.14em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {labels.multiHint}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedTopics([]);
                  setActiveStatus('all');
                }}
                className="cursor-pointer font-mono-meta text-[10px] uppercase tracking-[0.14em] underline underline-offset-4"
                style={{ color: 'var(--accent-gold)' }}
              >
                {labels.reset}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTopics([])}
              className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
              style={{
                borderColor:
                  selectedTopics.length === 0
                    ? 'var(--accent-gold)'
                    : 'var(--border-subtle)',
                backgroundColor:
                  selectedTopics.length === 0
                    ? 'var(--accent-gold-soft)'
                    : 'transparent',
                color:
                  selectedTopics.length === 0
                    ? 'var(--accent-gold-bright)'
                    : 'var(--ink-secondary)',
              }}
            >
              {labels.allTopics}
            </button>
            {topics.map((topic) => {
              const active = selectedTopics.includes(topic.key);
              return (
                <button
                  key={topic.key}
                  type="button"
                  onClick={() => toggleTopic(topic.key)}
                  aria-pressed={active}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
                  style={{
                    borderColor: active
                      ? 'var(--accent-gold)'
                      : 'var(--border-subtle)',
                    backgroundColor: active
                      ? 'var(--accent-gold-soft)'
                      : 'transparent',
                    color: active
                      ? 'var(--accent-gold-bright)'
                      : 'var(--ink-secondary)',
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full inline-block"
                    style={{ backgroundColor: topic.accent }}
                  />
                  {topic.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results grid */}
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
                setSelectedTopics([]);
                setActiveStatus('all');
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
              key={item.slug}
              className="group border p-6 flex flex-col justify-between transition-colors hover:border-[var(--border-strong)]"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div>
                <div
                  className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b font-mono-meta text-[11px] uppercase tracking-[0.14em]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full inline-block"
                      style={{ backgroundColor: item.primaryAccent }}
                    />
                    {item.topics.map((tp, idx) => (
                      <span key={tp.key} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <span style={{ color: 'var(--ink-muted)' }}>·</span>}
                        <span style={{ color: tp.accent }}>{tp.label}</span>
                      </span>
                    ))}
                  </div>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {item.statusLabel} · {item.readingTime} {item.readingTimeLabel}
                  </span>
                </div>

                {item.coverImage && (
                  <a href={item.href} className="block editorial-plate mb-5 aspect-[16/9]">
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.02]"
                    />
                  </a>
                )}

                <h2 className="font-display text-2xl sm:text-[1.7rem] font-medium leading-snug group-hover:text-[var(--accent-gold-bright)] transition-colors">
                  <a href={item.href}>{item.title}</a>
                </h2>
                {item.subtitle && (
                  <p className="font-display italic text-lg mt-1" style={{ color: 'var(--ink-secondary)' }}>
                    {item.subtitle}
                  </p>
                )}
                <p className="font-prose text-[0.98rem] mt-3 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {item.abstract}
                </p>

                {item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono-meta text-[10px] uppercase tracking-[0.1em] px-2 py-0.5 border"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="pt-4 mt-6 border-t flex items-center justify-between font-mono-meta text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span style={{ color: 'var(--ink-muted)' }}>{item.dateFormatted}</span>
                <a
                  href={item.href}
                  className="uppercase tracking-[0.14em]"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {item.readEssayLabel} →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

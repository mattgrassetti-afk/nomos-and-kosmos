import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';

export interface FilterableArticleItem {
  slug: string;
  href: string;
  title: string;
  subtitle?: string;
  abstract: string;
  category: string;
  categoryLabel: string;
  categoryAccent: string;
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
  categories: Array<{ key: string; label: string }>;
  statuses: Array<{ key: string; label: string }>;
  labels: {
    searchPlaceholder: string;
    allCategories: string;
    allStatuses: string;
    resultsCount: string;
    empty: string;
    reset: string;
  };
}

export default function ArchiveFilter({
  items,
  categories,
  statuses,
  labels,
}: ArchiveFilterProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeStatus, setActiveStatus] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (activeStatus !== 'all' && item.status !== activeStatus) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.subtitle ?? '',
        item.abstract,
        item.categoryLabel,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query, activeCategory, activeStatus]);

  const hasFilters = query.trim() !== '' || activeCategory !== 'all' || activeStatus !== 'all';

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

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
            style={{
              borderColor: activeCategory === 'all' ? 'var(--accent-gold)' : 'var(--border-subtle)',
              backgroundColor: activeCategory === 'all' ? 'var(--accent-gold-soft)' : 'transparent',
              color: activeCategory === 'all' ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
            }}
          >
            {labels.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
              style={{
                borderColor: activeCategory === cat.key ? 'var(--accent-gold)' : 'var(--border-subtle)',
                backgroundColor: activeCategory === cat.key ? 'var(--accent-gold-soft)' : 'transparent',
                color: activeCategory === cat.key ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
              }}
            >
              {cat.label}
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
                setActiveCategory('all');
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
                  <span className="flex items-center gap-2" style={{ color: item.categoryAccent }}>
                    <span
                      className="w-1.5 h-1.5 rounded-full inline-block"
                      style={{ backgroundColor: item.categoryAccent }}
                    />
                    {item.categoryLabel}
                  </span>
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
                        {tag}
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

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';

export interface FilterableReferenceItem {
  slug: string;
  href: string;
  title: string;
  author: string;
  year: string;
  kind: string;
  kindLabel: string;
  domain: string;
  domainLabel: string;
  domainAccent: string;
  summary: string;
  recordLabel: string;
  tags: string[];
}

interface LibraryFilterProps {
  items: FilterableReferenceItem[];
  kinds: Array<{ key: string; label: string }>;
  domains: Array<{ key: string; label: string }>;
  labels: {
    searchPlaceholder: string;
    allKinds: string;
    allDomains: string;
    resultsCount: string;
    empty: string;
  };
}

export default function LibraryFilter({
  items,
  kinds,
  domains,
  labels,
}: LibraryFilterProps) {
  const [query, setQuery] = useState('');
  const [activeKind, setActiveKind] = useState('all');
  const [activeDomain, setActiveDomain] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeKind !== 'all' && item.kind !== activeKind) return false;
      if (activeDomain !== 'all' && item.domain !== activeDomain) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.author,
        item.year,
        item.summary,
        item.domainLabel,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query, activeKind, activeDomain]);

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

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeDomain}
              onChange={(e) => setActiveDomain(e.target.value)}
              className="cursor-pointer font-mono-meta text-xs uppercase tracking-[0.1em] px-3 py-2 border outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-secondary)',
              }}
            >
              <option value="all">{labels.allDomains}</option>
              {domains.map((dom) => (
                <option key={dom.key} value={dom.key}>
                  {dom.label}
                </option>
              ))}
            </select>

            <span className="font-mono-meta text-xs px-2" style={{ color: 'var(--ink-muted)' }}>
              {filtered.length} {labels.resultsCount}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => setActiveKind('all')}
            className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
            style={{
              borderColor: activeKind === 'all' ? 'var(--accent-gold)' : 'var(--border-subtle)',
              backgroundColor: activeKind === 'all' ? 'var(--accent-gold-soft)' : 'transparent',
              color: activeKind === 'all' ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
            }}
          >
            {labels.allKinds}
          </button>
          {kinds.map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={() => setActiveKind(k.key)}
              className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
              style={{
                borderColor: activeKind === k.key ? 'var(--accent-gold)' : 'var(--border-subtle)',
                backgroundColor: activeKind === k.key ? 'var(--accent-gold-soft)' : 'transparent',
                color: activeKind === k.key ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
              }}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="border p-12 text-center"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <p className="font-prose text-lg" style={{ color: 'var(--ink-secondary)' }}>
            {labels.empty}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article
              key={item.slug}
              className="group border p-5 sm:p-6 flex flex-col justify-between transition-colors hover:border-[var(--border-strong)]"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div>
                <div
                  className="flex items-center justify-between gap-2 font-mono-meta text-[11px] uppercase tracking-[0.14em] pb-3 mb-3 border-b"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span style={{ color: item.domainAccent }}>{item.kindLabel}</span>
                  <span style={{ color: 'var(--ink-muted)' }}>{item.year}</span>
                </div>
                <p className="font-mono-meta text-xs uppercase tracking-[0.1em]" style={{ color: 'var(--ink-secondary)' }}>
                  {item.author}
                </p>
                <h2 className="font-display text-2xl font-medium mt-1 leading-snug group-hover:text-[var(--accent-gold-bright)] transition-colors">
                  <a href={item.href}>{item.title}</a>
                </h2>
                <p className="font-prose text-[0.95rem] mt-3 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {item.summary}
                </p>
              </div>
              <div
                className="pt-4 mt-5 border-t flex items-center justify-between font-mono-meta text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span style={{ color: 'var(--ink-muted)' }}>{item.domainLabel}</span>
                <a href={item.href} className="uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                  {item.recordLabel} →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

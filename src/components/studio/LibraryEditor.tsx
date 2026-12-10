import { useMemo, useState } from 'react';
import { BookOpen, Plus, Save, Trash2 } from 'lucide-react';
import {
  slugifyClient,
  STUDIO_INPUT_CLASS,
  STUDIO_INPUT_STYLE,
} from '@/components/studio/StudioFields';
import type { UnifiedArticle } from '@/components/studio/ArticlesEditor';

export interface StudioReference {
  slug: string;
  lang: 'it' | 'en';
  originalSlug?: string;
  originalLang?: 'it' | 'en';
  frontmatter: {
    title: string;
    author: string;
    year: string;
    lang: 'it' | 'en';
    translationKey: string;
    kind: 'monografia' | 'saggio' | 'romanzo' | 'sentenza' | 'concetto';
    domain: 'filosofia-del-diritto' | 'filosofia' | 'diritto' | 'sci-fi' | 'fantasy';
    publisher?: string;
    identifier?: string;
    keyQuote?: string;
    summary: string;
    tags: string[];
  };
  body: string;
}

export function emptyReference(lang: 'it' | 'en' = 'it'): StudioReference {
  return {
    slug: '',
    lang,
    frontmatter: {
      title: '',
      author: '',
      year: String(new Date().getFullYear()),
      lang,
      translationKey: '',
      kind: 'monografia',
      domain: 'filosofia-del-diritto',
      publisher: '',
      identifier: '',
      keyQuote: '',
      summary: '',
      tags: [],
    },
    body: '',
  };
}

export function LibraryEditor({
  articles,
  references,
  saving,
  onReload,
  onNotify,
  onAuthExpired,
}: {
  articles: UnifiedArticle[];
  references: StudioReference[];
  saving: boolean;
  onReload: () => Promise<void>;
  onNotify: (type: 'ok' | 'err', text: string, link?: string) => void;
  onAuthExpired: () => void;
}) {
  const [refLangFilter, setRefLangFilter] = useState<'all' | 'it' | 'en'>('all');
  const [activeRef, setActiveRef] = useState<StudioReference>(
    () => references[0] || emptyReference('it')
  );
  const [refTagsInput, setRefTagsInput] = useState(
    () => (references[0]?.frontmatter.tags || []).join(', ')
  );
  const [busy, setBusy] = useState(false);

  // Live preview of titles automatically collected from articles
  const citedWorksSummary = useMemo(() => {
    const map = new Map<string, { author: string; title: string; year?: string; articles: string[] }>();
    for (const art of articles) {
      const artTitle = art.it.title || art.en.title || art.translationKey;
      for (const r of art.shared.references) {
        if (!r.author || !r.title) continue;
        const k = `${r.author.trim().toLowerCase()}::${r.title.trim().toLowerCase()}`;
        const existing = map.get(k);
        if (existing) {
          if (!existing.articles.includes(artTitle)) existing.articles.push(artTitle);
        } else {
          map.set(k, {
            author: r.author.trim(),
            title: r.title.trim(),
            year: r.year,
            articles: [artTitle],
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.author.localeCompare(b.author));
  }, [articles]);

  const selectRef = (r: StudioReference) => {
    setActiveRef(JSON.parse(JSON.stringify(r)));
    setRefTagsInput((r.frontmatter.tags || []).join(', '));
  };

  const saveReference = async () => {
    const slug = slugifyClient(activeRef.slug || activeRef.frontmatter.title);
    if (!slug || !activeRef.frontmatter.title.trim() || !activeRef.frontmatter.author.trim()) {
      onNotify('err', 'Inserisci almeno titolo e autore della scheda.');
      return;
    }
    setBusy(true);
    try {
      const parsedTags = refTagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch('/api/studio/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          lang: activeRef.lang,
          originalSlug: activeRef.originalSlug,
          originalLang: activeRef.originalLang,
          frontmatter: {
            ...activeRef.frontmatter,
            lang: activeRef.lang,
            translationKey: activeRef.frontmatter.translationKey.trim() || slug,
            tags: parsedTags,
          },
          body: activeRef.body,
        }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio scheda');
      setActiveRef((prev) => ({
        ...prev,
        slug: json.slug,
        originalSlug: json.slug,
        originalLang: json.lang,
      }));
      await onReload();
      onNotify(
        'ok',
        json.mode === 'github'
          ? 'Nota di lettura pubblicata su GitHub! Cloudflare Pages aggiornerà il sito.'
          : `Nota di lettura salvata (${json.lang}/${json.slug}.md)`,
        json.commitUrl
      );
    } catch (err: any) {
      onNotify('err', err?.message || 'Errore salvataggio');
    } finally {
      setBusy(false);
    }
  };

  const deleteReference = async () => {
    if (!activeRef.originalSlug) return;
    if (!window.confirm(`Eliminare la scheda "${activeRef.frontmatter.title}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch('/api/studio/reference', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: activeRef.originalSlug, lang: activeRef.originalLang }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const json = await res.json();
      setActiveRef(emptyReference('it'));
      setRefTagsInput('');
      await onReload();
      onNotify('ok', 'Scheda eliminata.', json.commitUrl);
    } finally {
      setBusy(false);
    }
  };

  const filteredRefs = references.filter(
    (r) => refLangFilter === 'all' || r.lang === refLangFilter
  );
  const isWorking = saving || busy;

  return (
    <div className="space-y-6">
      {/* Live Automatic Bibliography Preview */}
      <div
        className="border p-5 space-y-3"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono-meta text-xs uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
            <BookOpen className="w-4 h-4" />
            <span>Bibliografia Estratta dagli Articoli ({citedWorksSummary.length})</span>
          </div>
          <span className="font-mono-meta text-[10px]" style={{ color: 'var(--ink-muted)' }}>
            Ogni titolo citato negli articoli pubblicati entra automaticamente in /biblioteca
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
          {citedWorksSummary.map((w, idx) => (
            <div
              key={idx}
              className="border p-2.5 text-xs space-y-1"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              <div className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--accent-gold)' }}>
                {w.author} {w.year ? `(${w.year})` : ''}
              </div>
              <div className="font-display text-sm leading-snug">{w.title}</div>
              <div className="font-mono-meta text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                Citato in {w.articles.length} {w.articles.length === 1 ? 'scritto' : 'scritti'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Extended Reading Notes Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <aside
          className="xl:col-span-4 border p-4 space-y-4"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
                Note Estese (Opzionali)
              </p>
              <h2 className="font-display text-lg">Schede Approfondimento ({references.length})</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveRef(emptyReference('it'));
                setRefTagsInput('');
              }}
              className="cursor-pointer inline-flex items-center gap-1 font-mono-meta text-[11px] uppercase px-2.5 py-1.5 border"
              style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
            >
              <Plus className="w-3.5 h-3.5" /> Nuova
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(['all', 'it', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setRefLangFilter(l)}
                className="cursor-pointer font-mono-meta text-[10px] uppercase py-1.5 border"
                style={{
                  borderColor: refLangFilter === l ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  color: refLangFilter === l ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
                }}
              >
                {l === 'all' ? 'Tutte' : l.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {filteredRefs.map((r) => {
              const selected = activeRef.slug === r.slug && activeRef.lang === r.lang;
              return (
                <button
                  key={`${r.lang}-${r.slug}`}
                  type="button"
                  onClick={() => selectRef(r)}
                  className="cursor-pointer w-full text-left p-3 border"
                  style={{
                    borderColor: selected ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    backgroundColor: selected ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                  }}
                >
                  <div className="flex justify-between font-mono-meta text-[10px] uppercase" style={{ color: 'var(--accent-gold)' }}>
                    <span>{r.lang} · {r.frontmatter.kind}</span>
                    <span>{r.frontmatter.year}</span>
                  </div>
                  <div className="font-display text-base mt-1">{r.frontmatter.title}</div>
                  <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>{r.frontmatter.author}</div>
                </button>
              );
            })}
          </div>
        </aside>

        <div
          className="xl:col-span-8 border p-5 sm:p-7 space-y-5"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2">
              {(['it', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() =>
                    setActiveRef((p) => ({
                      ...p,
                      lang: l,
                      frontmatter: { ...p.frontmatter, lang: l },
                    }))
                  }
                  className="cursor-pointer font-mono-meta text-xs uppercase px-3 py-1.5 border"
                  style={{
                    borderColor: activeRef.lang === l ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    color: activeRef.lang === l ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                  }}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {activeRef.originalSlug && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={deleteReference}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase px-3 py-2 border"
                  style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={isWorking}
                onClick={saveReference}
                className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border"
                style={{
                  borderColor: 'var(--accent-gold)',
                  backgroundColor: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold-bright)',
                }}
              >
                <Save className="w-3.5 h-3.5" />
                Salva Nota di Lettura
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Titolo opera *"
              value={activeRef.frontmatter.title}
              onChange={(e) =>
                setActiveRef((p) => ({
                  ...p,
                  slug: p.originalSlug ? p.slug : slugifyClient(e.target.value),
                  frontmatter: { ...p.frontmatter, title: e.target.value },
                }))
              }
              className={STUDIO_INPUT_CLASS}
              style={STUDIO_INPUT_STYLE}
            />
            <input
              type="text"
              placeholder="Autore *"
              value={activeRef.frontmatter.author}
              onChange={(e) =>
                setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, author: e.target.value } }))
              }
              className={STUDIO_INPUT_CLASS}
              style={STUDIO_INPUT_STYLE}
            />
            <input
              type="text"
              placeholder="Anno *"
              value={activeRef.frontmatter.year}
              onChange={(e) =>
                setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, year: e.target.value } }))
              }
              className={`${STUDIO_INPUT_CLASS} font-mono-meta`}
              style={STUDIO_INPUT_STYLE}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={activeRef.frontmatter.kind}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, kind: e.target.value as any } }))
                }
                className={`${STUDIO_INPUT_CLASS} font-mono-meta text-xs`}
                style={STUDIO_INPUT_STYLE}
              >
                <option value="monografia">Monografia</option>
                <option value="saggio">Saggio</option>
                <option value="romanzo">Romanzo</option>
                <option value="sentenza">Sentenza / Fonte</option>
                <option value="concetto">Concetto</option>
              </select>
              <select
                value={activeRef.frontmatter.domain}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, domain: e.target.value as any } }))
                }
                className={`${STUDIO_INPUT_CLASS} font-mono-meta text-xs`}
                style={STUDIO_INPUT_STYLE}
              >
                <option value="filosofia-del-diritto">Filosofia del Diritto</option>
                <option value="filosofia">Filosofia</option>
                <option value="diritto">Diritto</option>
                <option value="sci-fi">Fantascienza</option>
                <option value="fantasy">Fantasy</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Editore / Rivista (opzionale)"
              value={activeRef.frontmatter.publisher || ''}
              onChange={(e) =>
                setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, publisher: e.target.value } }))
              }
              className={STUDIO_INPUT_CLASS}
              style={STUDIO_INPUT_STYLE}
            />
            <input
              type="text"
              placeholder="ISBN / DOI / Riferimento (opzionale)"
              value={activeRef.frontmatter.identifier || ''}
              onChange={(e) =>
                setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, identifier: e.target.value } }))
              }
              className={`${STUDIO_INPUT_CLASS} font-mono-meta text-xs`}
              style={STUDIO_INPUT_STYLE}
            />
            <input
              type="text"
              placeholder="Sintesi breve *"
              value={activeRef.frontmatter.summary}
              onChange={(e) =>
                setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, summary: e.target.value } }))
              }
              className={`${STUDIO_INPUT_CLASS} md:col-span-2`}
              style={STUDIO_INPUT_STYLE}
            />
            <textarea
              rows={2}
              placeholder="Passaggio chiave / Citazione (opzionale)"
              value={activeRef.frontmatter.keyQuote || ''}
              onChange={(e) =>
                setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, keyQuote: e.target.value } }))
              }
              className={`${STUDIO_INPUT_CLASS} md:col-span-2`}
              style={STUDIO_INPUT_STYLE}
            />
            <input
              type="text"
              placeholder="Tag separati da virgola"
              value={refTagsInput}
              onChange={(e) => setRefTagsInput(e.target.value)}
              className={`${STUDIO_INPUT_CLASS} md:col-span-2 font-mono-meta text-xs`}
              style={STUDIO_INPUT_STYLE}
            />
            <textarea
              rows={10}
              placeholder="Note di lettura e commento filosofico in Markdown..."
              value={activeRef.body}
              onChange={(e) => setActiveRef((p) => ({ ...p, body: e.target.value }))}
              className="md:col-span-2 p-3 border text-xs font-mono-meta outline-none"
              style={STUDIO_INPUT_STYLE}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

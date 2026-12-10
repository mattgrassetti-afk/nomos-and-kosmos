import { useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import {
  Copy,
  ExternalLink,
  Image as ImageIcon,
  ImagePlus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  FieldInput,
  FieldSelect,
  FieldShell,
  FieldTextarea,
  MultiTagPicker,
  SlugInput,
  slugifyClient,
  STUDIO_INPUT_CLASS,
  STUDIO_INPUT_STYLE,
  ToggleField,
} from '@/components/studio/StudioFields';
import { UI } from '@/i18n/translations';
import type { TopicKey } from '@/lib/taxonomy';

export interface ArticleReference {
  author: string;
  title: string;
  year?: string;
  note?: string;
  url?: string;
  addedDate?: string;
}

export interface LocalizedArticleFields {
  slug: string;
  title: string;
  subtitle: string;
  abstract: string;
  coverCaption: string;
  epigraph: { quote: string; author: string; source: string };
  body: string;
}

export type ArticleLangMode = 'it' | 'en' | 'both';

export interface UnifiedArticle {
  translationKey: string;
  mode: ArticleLangMode;
  originalSlugs: { it?: string; en?: string };
  shared: {
    date: string;
    updatedDate: string;
    topics: TopicKey[];
    status: 'frammento' | 'indagine' | 'saggio';
    draft: boolean;
    featured: boolean;
    coverImage: string;
    tags: string[];
    references: ArticleReference[];
  };
  it: LocalizedArticleFields;
  en: LocalizedArticleFields;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export function emptyLocalizedArticle(): LocalizedArticleFields {
  return {
    slug: '',
    title: '',
    subtitle: '',
    abstract: '',
    coverCaption: '',
    epigraph: { quote: '', author: '', source: '' },
    body: '',
  };
}

export function emptyUnifiedArticle(mode: ArticleLangMode = 'it'): UnifiedArticle {
  return {
    translationKey: '',
    mode,
    originalSlugs: {},
    shared: {
      date: todayIso(),
      updatedDate: '',
      topics: ['articoli'],
      status: 'saggio',
      draft: false,
      featured: false,
      coverImage: '',
      tags: [],
      references: [],
    },
    it: emptyLocalizedArticle(),
    en: emptyLocalizedArticle(),
  };
}

export function groupArticlesByTranslationKey(rawArticles: any[]): UnifiedArticle[] {
  const map = new Map<string, { it?: any; en?: any }>();
  for (const a of rawArticles) {
    const key = String(a.frontmatter?.translationKey || a.slug);
    const entry = map.get(key) || {};
    if (a.lang === 'it') entry.it = a;
    if (a.lang === 'en') entry.en = a;
    map.set(key, entry);
  }

  const unified: UnifiedArticle[] = [];
  for (const [key, pair] of map.entries()) {
    const primary = pair.it || pair.en;
    if (!primary) continue;
    const mode: ArticleLangMode = pair.it && pair.en ? 'both' : pair.it ? 'it' : 'en';

    const mapLoc = (item?: any): LocalizedArticleFields => {
      if (!item) return emptyLocalizedArticle();
      return {
        slug: item.slug || '',
        title: item.frontmatter?.title || '',
        subtitle: item.frontmatter?.subtitle || '',
        abstract: item.frontmatter?.abstract || '',
        coverCaption: item.frontmatter?.coverCaption || '',
        epigraph: {
          quote: item.frontmatter?.epigraph?.quote || '',
          author: item.frontmatter?.epigraph?.author || '',
          source: item.frontmatter?.epigraph?.source || '',
        },
        body: item.body || '',
      };
    };

    const topics: TopicKey[] =
      Array.isArray(primary.frontmatter?.topics) && primary.frontmatter.topics.length > 0
        ? primary.frontmatter.topics
        : ['articoli'];

    unified.push({
      translationKey: key,
      mode,
      originalSlugs: {
        it: pair.it?.slug,
        en: pair.en?.slug,
      },
      shared: {
        date: primary.frontmatter?.date || todayIso(),
        updatedDate: primary.frontmatter?.updatedDate || '',
        topics,
        status: primary.frontmatter?.status || 'saggio',
        draft: Boolean(primary.frontmatter?.draft),
        featured: Boolean(primary.frontmatter?.featured),
        coverImage: primary.frontmatter?.coverImage || '',
        tags: Array.isArray(primary.frontmatter?.tags) ? primary.frontmatter.tags : [],
        references: Array.isArray(primary.frontmatter?.references)
          ? primary.frontmatter.references
          : [],
      },
      it: mapLoc(pair.it),
      en: mapLoc(pair.en),
    });
  }

  return unified.sort((a, b) => b.shared.date.localeCompare(a.shared.date));
}

export function ArticlesEditor({
  articles,
  covers,
  saving,
  onReload,
  onNotify,
  onAuthExpired,
  onUploadImage,
}: {
  articles: UnifiedArticle[];
  covers: string[];
  saving: boolean;
  onReload: (preserveKey?: string) => Promise<void>;
  onNotify: (type: 'ok' | 'err', text: string, link?: string) => void;
  onAuthExpired: () => void;
  onUploadImage: (file: File, folder: 'covers' | 'uploads') => Promise<string | null>;
}) {
  const [filter, setFilter] = useState<'all' | 'published' | 'drafts'>('all');
  const [activeArticle, setActiveArticle] = useState<UnifiedArticle>(
    () => articles[0] || emptyUnifiedArticle('it')
  );
  const [editingLangTab, setEditingLangTab] = useState<'it' | 'en'>(
    () => (articles[0]?.mode === 'en' ? 'en' : 'it')
  );
  const [tagsInput, setTagsInput] = useState(() => (articles[0]?.shared.tags || []).join(', '));
  const [slugLocked, setSlugLocked] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const selectArticle = (art: UnifiedArticle) => {
    const clone: UnifiedArticle = JSON.parse(JSON.stringify(art));
    setActiveArticle(clone);
    setTagsInput((clone.shared.tags || []).join(', '));
    setEditingLangTab(clone.mode === 'en' ? 'en' : 'it');
    setSlugLocked(true);
  };

  const handleCreateNew = () => {
    setActiveArticle(emptyUnifiedArticle('it'));
    setTagsInput('');
    setEditingLangTab('it');
    setSlugLocked(false);
  };

  const handleDuplicate = () => {
    const clone: UnifiedArticle = JSON.parse(JSON.stringify(activeArticle));
    clone.translationKey = clone.translationKey ? `${clone.translationKey}-copia` : '';
    clone.originalSlugs = {};
    clone.shared.draft = true;
    clone.shared.featured = false;
    if (clone.it.title) clone.it.title = `${clone.it.title} (Copia)`;
    if (clone.it.slug) clone.it.slug = `${clone.it.slug}-copia`;
    if (clone.en.title) clone.en.title = `${clone.en.title} (Copy)`;
    if (clone.en.slug) clone.en.slug = `${clone.en.slug}-copy`;
    setActiveArticle(clone);
    setSlugLocked(false);
  };

  const currentLang: 'it' | 'en' =
    activeArticle.mode === 'both' ? editingLangTab : activeArticle.mode;
  const currentLoc = activeArticle[currentLang];

  const updateCurrentLoc = (patch: Partial<LocalizedArticleFields>) => {
    setActiveArticle((prev) => ({
      ...prev,
      [currentLang]: {
        ...prev[currentLang],
        ...patch,
      },
    }));
  };

  const previewHtml = useMemo(() => {
    const rawHtml = marked.parse(currentLoc.body || '', { gfm: true }) as string;
    if (typeof window === 'undefined') return rawHtml;
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/[^/])/i,
    });
  }, [currentLoc.body]);

  const insertMarginalia = () => {
    const body = currentLoc.body || '';
    const matches = Array.from(body.matchAll(/\[\^(\d+)\]/g)).map((m) => Number(m[1]));
    const nextNum = matches.length ? Math.max(...matches) + 1 : 1;
    const ta = bodyTextareaRef.current;
    const pos = ta ? ta.selectionStart : body.length;
    const glossPlaceholder =
      currentLang === 'it'
        ? 'Inserisci qui la glossa a margine.'
        : 'Enter your marginalia note here.';
    const updated = `${body.slice(0, pos)}[^${nextNum}]${body.slice(pos)}\n\n[^${nextNum}]: ${glossPlaceholder}`;
    updateCurrentLoc({ body: updated });
  };

  const insertSnippet = (snippet: string) => {
    const body = currentLoc.body || '';
    const ta = bodyTextareaRef.current;
    const pos = ta ? ta.selectionStart : body.length;
    updateCurrentLoc({ body: `${body.slice(0, pos)}${snippet}${body.slice(pos)}` });
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await onUploadImage(file, 'covers');
    if (url) {
      setActiveArticle((prev) => ({
        ...prev,
        shared: { ...prev.shared, coverImage: url },
      }));
    }
    e.target.value = '';
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInline(true);
    try {
      const url = await onUploadImage(file, 'uploads');
      if (url) {
        const altLabel = currentLang === 'it' ? 'Didascalia immagine' : 'Image caption';
        insertSnippet(`\n\n![${altLabel}](${url})\n\n`);
      }
    } finally {
      setUploadingInline(false);
      e.target.value = '';
    }
  };

  const saveArticle = async () => {
    const mode = activeArticle.mode;
    if ((mode === 'it' || mode === 'both') && (!activeArticle.it.title.trim() || !activeArticle.it.abstract.trim())) {
      setEditingLangTab('it');
      onNotify('err', 'Compila almeno Titolo e Abstract nella scheda Italiano (ITA).');
      return;
    }
    if ((mode === 'en' || mode === 'both') && (!activeArticle.en.title.trim() || !activeArticle.en.abstract.trim())) {
      setEditingLangTab('en');
      onNotify('err', 'Compila almeno Title e Abstract nella scheda English (ENG).');
      return;
    }

    setBusy(true);
    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        mode,
        translationKey:
          activeArticle.translationKey.trim() ||
          slugifyClient(activeArticle.it.title || activeArticle.en.title),
        originalSlugs: activeArticle.originalSlugs,
        shared: {
          ...activeArticle.shared,
          tags: parsedTags,
        },
        it:
          mode === 'it' || mode === 'both'
            ? {
                ...activeArticle.it,
                slug: slugifyClient(activeArticle.it.slug || activeArticle.it.title),
              }
            : undefined,
        en:
          mode === 'en' || mode === 'both'
            ? {
                ...activeArticle.en,
                slug: slugifyClient(activeArticle.en.slug || activeArticle.en.title),
              }
            : undefined,
      };

      const res = await fetch('/api/studio/article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio');

      await onReload(json.translationKey);
      const msg =
        json.mode === 'github'
          ? activeArticle.shared.draft
            ? 'Bozza salvata su GitHub (nascosta sul sito pubblico).'
            : 'Pubblicato su GitHub! Cloudflare Pages aggiornerà il sito automaticamente.'
          : activeArticle.shared.draft
            ? 'Bozza salvata su disco locale.'
            : 'Articolo salvato su disco locale.';
      onNotify('ok', msg, json.commitUrl);
      setSlugLocked(true);
    } catch (err: any) {
      onNotify('err', err?.message || 'Errore nel salvataggio');
    } finally {
      setBusy(false);
    }
  };

  const deleteArticle = async () => {
    if (!activeArticle.originalSlugs.it && !activeArticle.originalSlugs.en) return;
    const label = activeArticle.it.title || activeArticle.en.title || activeArticle.translationKey;
    if (!window.confirm(`Eliminare definitivamente "${label}" (in tutte le lingue collegate)?`)) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/studio/article', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slugs: activeArticle.originalSlugs }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore eliminazione');
      setActiveArticle(emptyUnifiedArticle('it'));
      setTagsInput('');
      await onReload();
      onNotify('ok', 'Articolo eliminato.', json.commitUrl);
    } catch (err: any) {
      onNotify('err', err?.message || 'Errore eliminazione');
    } finally {
      setBusy(false);
    }
  };

  const filteredArticles = articles.filter((a) => {
    if (filter === 'drafts') return a.shared.draft;
    if (filter === 'published') return !a.shared.draft;
    return true;
  });

  const isWorking = saving || busy;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT SIDEBAR */}
      <aside
        className="xl:col-span-4 border p-4 space-y-4"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
              Capitolo I
            </p>
            <h2 className="font-display text-lg font-medium">
              Scritti ({articles.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-2 border"
            style={{
              borderColor: 'var(--accent-gold)',
              backgroundColor: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold-bright)',
            }}
          >
            <Plus className="w-3.5 h-3.5" /> Nuovo
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'all', label: 'Tutti' },
              { id: 'published', label: 'Pubblici' },
              { id: 'drafts', label: 'Bozze' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className="cursor-pointer font-mono-meta text-[10px] uppercase py-1.5 border"
              style={{
                borderColor: filter === f.id ? 'var(--accent-gold)' : 'var(--border-subtle)',
                backgroundColor: filter === f.id ? 'var(--accent-gold-soft)' : 'transparent',
                color: filter === f.id ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
          {filteredArticles.map((art) => {
            const isSelected = activeArticle.translationKey === art.translationKey && Boolean(art.translationKey);
            const title = art.it.title || art.en.title || art.translationKey;
            return (
              <button
                key={art.translationKey}
                type="button"
                onClick={() => selectArticle(art)}
                className="cursor-pointer w-full text-left p-3 border transition-colors"
                style={{
                  borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: isSelected ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-1 font-mono-meta text-[10px] uppercase">
                  <span style={{ color: 'var(--accent-gold)' }}>
                    {art.mode === 'both' ? 'ITA & ENG' : art.mode.toUpperCase()}
                  </span>
                  <span style={{ color: art.shared.draft ? 'var(--accent-crimson)' : 'var(--ink-muted)' }}>
                    {art.shared.draft ? 'BOZZA' : art.shared.date}
                  </span>
                </div>
                <div className="font-display text-base leading-snug mt-1 truncate">{title}</div>
                <div className="font-mono-meta text-[10px] mt-1 truncate" style={{ color: 'var(--ink-muted)' }}>
                  {art.shared.topics.map((tp) => UI.it.topics[tp]).join(' · ')}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* MAIN EDITOR */}
      <div
        className="xl:col-span-8 border p-5 sm:p-7 space-y-6"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        {/* Top Action Row */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'it', label: 'Solo ITA' },
                { id: 'en', label: 'Solo ENG' },
                { id: 'both', label: 'ITA & ENG' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveArticle((p) => ({ ...p, mode: m.id }));
                  if (m.id === 'it' || m.id === 'en') setEditingLangTab(m.id);
                }}
                className="cursor-pointer font-mono-meta text-[11px] uppercase px-3 py-1.5 border"
                style={{
                  borderColor: activeArticle.mode === m.id ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: activeArticle.mode === m.id ? 'var(--accent-gold-soft)' : 'transparent',
                  color: activeArticle.mode === m.id ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!activeArticle.shared.draft && activeArticle.originalSlugs[currentLang] && (
              <a
                href={`/${currentLang}/${currentLang === 'it' ? 'scritti' : 'writings'}/${activeArticle.originalSlugs[currentLang]}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-2 border"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-gold)' }}
              >
                <span>Apri</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={handleDuplicate}
              className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-2 border"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Duplica</span>
            </button>
            {(activeArticle.originalSlugs.it || activeArticle.originalSlugs.en) && (
              <button
                type="button"
                disabled={isWorking}
                onClick={deleteArticle}
                className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-2 border"
                style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              disabled={isWorking}
              onClick={saveArticle}
              className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border"
              style={{
                borderColor: 'var(--accent-gold)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold-bright)',
              }}
            >
              <Save className="w-3.5 h-3.5" />
              {isWorking ? 'Salvataggio...' : 'Salva Scritto'}
            </button>
          </div>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <ToggleField
            label="Salva come Bozza"
            description="Nasconde lo scritto dal sito pubblico, RSS e sitemap."
            checked={activeArticle.shared.draft}
            onChange={(v) =>
              setActiveArticle((p) => ({ ...p, shared: { ...p.shared, draft: v } }))
            }
          />
          <ToggleField
            label="In Evidenza in Home"
            description="Mostra nella sezione Saggio in Evidenza dell'indice."
            checked={activeArticle.shared.featured}
            onChange={(v) =>
              setActiveArticle((p) => ({ ...p, shared: { ...p.shared, featured: v } }))
            }
          />
        </div>

        {/* Multi-Tag Picker (7 Canonical Tags) */}
        <MultiTagPicker
          selected={activeArticle.shared.topics}
          onChange={(nextTopics) =>
            setActiveArticle((p) => ({
              ...p,
              shared: { ...p.shared, topics: nextTopics },
            }))
          }
        />

        {/* Shared Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FieldSelect
            label="Stato Editoriale"
            value={activeArticle.shared.status}
            onChange={(val) =>
              setActiveArticle((p) => ({
                ...p,
                shared: { ...p.shared, status: val as any },
              }))
            }
            options={[
              { value: 'saggio', label: 'Saggio' },
              { value: 'indagine', label: 'Indagine' },
              { value: 'frammento', label: 'Frammento' },
            ]}
          />
          <FieldInput
            label="Data Pubblicazione"
            type="date"
            value={activeArticle.shared.date}
            onChange={(val) =>
              setActiveArticle((p) => ({ ...p, shared: { ...p.shared, date: val } }))
            }
          />
          <FieldInput
            label="Data Aggiornamento"
            type="date"
            value={activeArticle.shared.updatedDate}
            onChange={(val) =>
              setActiveArticle((p) => ({ ...p, shared: { ...p.shared, updatedDate: val } }))
            }
          />
        </div>

        {/* Language Tab Switcher for Dual Mode */}
        {activeArticle.mode === 'both' && (
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
            {(['it', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setEditingLangTab(l)}
                className="cursor-pointer font-mono-meta text-xs uppercase px-3 py-1.5 border"
                style={{
                  borderColor: editingLangTab === l ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: editingLangTab === l ? 'var(--accent-gold-soft)' : 'transparent',
                  color: editingLangTab === l ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                }}
              >
                Testi {l.toUpperCase()}
              </button>
            ))}
          </div>
        )}

        {/* Localized Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput
            label={`Titolo (${currentLang.toUpperCase()})`}
            required
            value={currentLoc.title}
            onChange={(val) =>
              updateCurrentLoc({
                title: val,
                slug: slugLocked ? currentLoc.slug : slugifyClient(val),
              })
            }
          />
          <SlugInput
            label={`Slug URL (${currentLang.toUpperCase()})`}
            value={currentLoc.slug}
            sourceTitle={currentLoc.title}
            locked={slugLocked}
            onToggleLock={() => setSlugLocked((l) => !l)}
            onChange={(val) => updateCurrentLoc({ slug: val })}
          />
        </div>

        <FieldInput
          label={`Sottotitolo (${currentLang.toUpperCase()})`}
          value={currentLoc.subtitle}
          onChange={(val) => updateCurrentLoc({ subtitle: val })}
        />

        <FieldTextarea
          label={`Abstract (${currentLang.toUpperCase()})`}
          required
          rows={3}
          value={currentLoc.abstract}
          onChange={(val) => updateCurrentLoc({ abstract: val })}
        />

        {/* Cover & Keywords */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldShell
            label="Copertina Opzionale"
            hint="Formati consentiti: PNG, JPG, WebP (max 4,5 MB)"
          >
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={activeArticle.shared.coverImage}
                onChange={(e) =>
                  setActiveArticle((p) => ({
                    ...p,
                    shared: { ...p.shared, coverImage: e.target.value },
                  }))
                }
                className={`${STUDIO_INPUT_CLASS} flex-1`}
                style={STUDIO_INPUT_STYLE}
              >
                <option value="">Solo Tipografia (nessuna copertina)</option>
                {covers.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <label
                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 border font-mono-meta text-[11px] uppercase"
                style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Carica</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
            </div>
          </FieldShell>

          <FieldInput
            label="Parole Chiave Libere (separate da virgola)"
            hint="Opzionali, mostrate in calce all'articolo"
            value={tagsInput}
            onChange={setTagsInput}
            placeholder="es. bona fides, kelsen, sovranità"
          />
        </div>

        {activeArticle.shared.coverImage && (
          <FieldInput
            label={`Didascalia Copertina (${currentLang.toUpperCase()})`}
            value={currentLoc.coverCaption}
            onChange={(val) => updateCurrentLoc({ coverCaption: val })}
          />
        )}

        {/* Epigraph */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border p-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="sm:col-span-3 font-mono-meta text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
            Epigrafe Opzionale ({currentLang.toUpperCase()})
          </div>
          <input
            type="text"
            placeholder="Citazione..."
            value={currentLoc.epigraph.quote}
            onChange={(e) =>
              updateCurrentLoc({ epigraph: { ...currentLoc.epigraph, quote: e.target.value } })
            }
            className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
            style={STUDIO_INPUT_STYLE}
          />
          <input
            type="text"
            placeholder="Autore"
            value={currentLoc.epigraph.author}
            onChange={(e) =>
              updateCurrentLoc({ epigraph: { ...currentLoc.epigraph, author: e.target.value } })
            }
            className={STUDIO_INPUT_CLASS}
            style={STUDIO_INPUT_STYLE}
          />
          <input
            type="text"
            placeholder="Opera / Fonte"
            value={currentLoc.epigraph.source}
            onChange={(e) =>
              updateCurrentLoc({ epigraph: { ...currentLoc.epigraph, source: e.target.value } })
            }
            className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
            style={STUDIO_INPUT_STYLE}
          />
        </div>

        {/* Markdown Editor + Sanitized Split Preview */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={insertMarginalia}
                className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
              >
                + Glossa [^n]
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n\n> Citazione\n\n')}
                className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
              >
                + Citazione
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n\n## Titolo Sezione\n\n')}
                className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
              >
                + H2
              </button>
              <label
                className="cursor-pointer inline-flex items-center gap-1 font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
              >
                <ImageIcon className="w-3 h-3" />
                <span>{uploadingInline ? 'Caricamento...' : '+ Immagine'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingInline}
                  onChange={handleInlineImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
            >
              {showPreview ? 'Solo Editor' : 'Anteprima Split'}
            </button>
          </div>

          <div className={`grid gap-4 ${showPreview ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
            <textarea
              ref={bodyTextareaRef}
              rows={16}
              value={currentLoc.body}
              onChange={(e) => updateCurrentLoc({ body: e.target.value })}
              placeholder={
                currentLang === 'it'
                  ? 'Scrivi il testo in Markdown. Usa [^1] per le glosse a margine...'
                  : 'Write in Markdown. Use [^1] for marginalia notes...'
              }
              className="w-full p-4 border font-mono-meta text-xs leading-relaxed outline-none"
              style={STUDIO_INPUT_STYLE}
            />
            {showPreview && (
              <div
                className="border p-5 overflow-y-auto max-h-[420px] philosophical-prose text-base"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            )}
          </div>
        </div>

        {/* Bibliographic References (automatically sync into Biblioteca!) */}
        <div className="border p-4 sm:p-5 space-y-4" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono-meta text-[11px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
                Riferimenti Bibliografici ({activeArticle.shared.references.length})
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                Ogni titolo inserito qui confluisce automaticamente nella sezione Biblioteca del sito.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveArticle((prev) => ({
                  ...prev,
                  shared: {
                    ...prev.shared,
                    references: [
                      ...prev.shared.references,
                      { author: '', title: '', year: '', note: '', url: '', addedDate: todayIso() },
                    ],
                  },
                }))
              }
              className="cursor-pointer inline-flex items-center gap-1 font-mono-meta text-[10px] uppercase px-2.5 py-1.5 border"
              style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
            >
              <Plus className="w-3 h-3" /> Aggiungi Titolo
            </button>
          </div>

          <div className="space-y-3">
            {activeArticle.shared.references.map((ref, idx) => (
              <div
                key={idx}
                className="border p-3 grid grid-cols-1 sm:grid-cols-12 gap-2"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <input
                  type="text"
                  placeholder="Autore *"
                  value={ref.author}
                  onChange={(e) => {
                    const next = [...activeArticle.shared.references];
                    next[idx] = { ...ref, author: e.target.value };
                    setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: next } }));
                  }}
                  className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                  style={STUDIO_INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="Titolo opera *"
                  value={ref.title}
                  onChange={(e) => {
                    const next = [...activeArticle.shared.references];
                    next[idx] = { ...ref, title: e.target.value };
                    setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: next } }));
                  }}
                  className={`${STUDIO_INPUT_CLASS} sm:col-span-5`}
                  style={STUDIO_INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="Anno"
                  value={ref.year || ''}
                  onChange={(e) => {
                    const next = [...activeArticle.shared.references];
                    next[idx] = { ...ref, year: e.target.value };
                    setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: next } }));
                  }}
                  className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
                  style={STUDIO_INPUT_STYLE}
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = activeArticle.shared.references.filter((_, i) => i !== idx);
                    setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: next } }));
                  }}
                  className="cursor-pointer inline-flex items-center justify-center border sm:col-span-1"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                  title="Rimuovi riferimento"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  placeholder="Nota di citazione / contesto (opzionale)"
                  value={ref.note || ''}
                  onChange={(e) => {
                    const next = [...activeArticle.shared.references];
                    next[idx] = { ...ref, note: e.target.value };
                    setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: next } }));
                  }}
                  className={`${STUDIO_INPUT_CLASS} sm:col-span-7 text-xs`}
                  style={STUDIO_INPUT_STYLE}
                />
                <input
                  type="url"
                  placeholder="URL https://... (opzionale)"
                  value={ref.url || ''}
                  onChange={(e) => {
                    const next = [...activeArticle.shared.references];
                    next[idx] = { ...ref, url: e.target.value };
                    setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: next } }));
                  }}
                  className={`${STUDIO_INPUT_CLASS} sm:col-span-5 text-xs font-mono-meta`}
                  style={STUDIO_INPUT_STYLE}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

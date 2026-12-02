import React, { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import {
  BookOpen,
  Cloud,
  ExternalLink,
  FileText,
  HardDrive,
  Image as ImageIcon,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  Save,
  Trash2,
  User,
} from 'lucide-react';
import type { SiteProfile } from '@/lib/profile';

interface ArticleReference {
  author: string;
  title: string;
  year?: string;
  note?: string;
  url?: string;
  addedDate?: string;
}

interface LocalizedArticleFields {
  slug: string;
  title: string;
  subtitle: string;
  abstract: string;
  coverCaption: string;
  epigraph: { quote: string; author: string; source: string };
  body: string;
}

type ArticleLangMode = 'it' | 'en' | 'both';

interface UnifiedArticle {
  translationKey: string;
  mode: ArticleLangMode;
  originalSlugs: { it?: string; en?: string };
  shared: {
    date: string;
    updatedDate: string;
    category: 'filosofia-del-diritto' | 'filosofia' | 'diritto' | 'sci-fi' | 'fantasy';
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

interface StudioReference {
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

type StudioTab = 'articles' | 'library' | 'profile';

const todayIso = () => new Date().toISOString().slice(0, 10);

function slugifyClient(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function emptyLocalized(): LocalizedArticleFields {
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

function emptyUnifiedArticle(mode: ArticleLangMode = 'it'): UnifiedArticle {
  return {
    translationKey: '',
    mode,
    originalSlugs: {},
    shared: {
      date: todayIso(),
      updatedDate: '',
      category: 'filosofia-del-diritto',
      status: 'saggio',
      draft: false,
      featured: false,
      coverImage: '',
      tags: [],
      references: [],
    },
    it: emptyLocalized(),
    en: emptyLocalized(),
  };
}

function emptyReference(lang: 'it' | 'en' = 'it'): StudioReference {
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

function groupArticlesByTranslationKey(rawArticles: any[]): UnifiedArticle[] {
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
      if (!item) return emptyLocalized();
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
        category: primary.frontmatter?.category || 'filosofia-del-diritto',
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

export default function StudioApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [storageMode, setStorageMode] = useState<'local' | 'github'>('local');

  const [codeInput, setCodeInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<StudioTab>('articles');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string; link?: string } | null>(null);

  const [articles, setArticles] = useState<UnifiedArticle[]>([]);
  const [references, setReferences] = useState<StudioReference[]>([]);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [covers, setCovers] = useState<string[]>([]);

  const [articleFilter, setArticleFilter] = useState<'all' | 'published' | 'drafts'>('all');
  const [activeArticle, setActiveArticle] = useState<UnifiedArticle>(emptyUnifiedArticle('it'));
  const [editingLangTab, setEditingLangTab] = useState<'it' | 'en'>('it');
  const [tagsInput, setTagsInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [refLangFilter, setRefLangFilter] = useState<'all' | 'it' | 'en'>('all');
  const [activeRef, setActiveRef] = useState<StudioReference>(emptyReference('it'));
  const [refTagsInput, setRefTagsInput] = useState('');

  const [profileLangTab, setProfileLangTab] = useState<'it' | 'en'>('it');
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const notify = (type: 'ok' | 'err', text: string, link?: string) => {
    setStatusMsg({ type, text, link });
    setTimeout(() => setStatusMsg(null), 6500);
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/studio/auth');
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        setAuthConfigured(data.configured !== false);
        if (data.mode === 'github' || data.mode === 'local') setStorageMode(data.mode);
      } catch {
        setAuthenticated(false);
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  const selectArticle = (art: UnifiedArticle) => {
    const clone: UnifiedArticle = JSON.parse(JSON.stringify(art));
    setActiveArticle(clone);
    setTagsInput((clone.shared.tags || []).join(', '));
    setEditingLangTab(clone.mode === 'en' ? 'en' : 'it');
  };

  const selectRef = (r: StudioReference) => {
    setActiveRef(JSON.parse(JSON.stringify(r)));
    setRefTagsInput((r.frontmatter.tags || []).join(', '));
  };

  const loadAll = async (preserveKey?: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/studio/content');
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Impossibile caricare i contenuti');

      if (data.mode === 'github' || data.mode === 'local') setStorageMode(data.mode);

      const grouped = groupArticlesByTranslationKey(data.articles || []);
      const loadedRefs: StudioReference[] = (data.references || []).map((r: any) => ({
        ...r,
        originalSlug: r.slug,
        originalLang: r.lang,
        frontmatter: {
          ...emptyReference(r.lang).frontmatter,
          ...r.frontmatter,
          tags: Array.isArray(r.frontmatter?.tags) ? r.frontmatter.tags : [],
        },
      }));

      setArticles(grouped);
      setReferences(loadedRefs);
      setProfile(data.profile || null);
      setCovers(data.covers || []);

      if (preserveKey) {
        const found = grouped.find((g) => g.translationKey === preserveKey);
        if (found) selectArticle(found);
      } else if (grouped.length > 0 && !activeArticle.translationKey) {
        selectArticle(grouped[0]);
      }

      if (loadedRefs.length > 0 && !activeRef.slug) {
        selectRef(loadedRefs[0]);
      }
    } catch (e: any) {
      notify('err', e?.message || 'Errore di caricamento');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authenticated) {
      loadAll();
    }
  }, [authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/studio/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeInput,
          password: passwordInput,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Accesso negato.');
        return;
      }
      setCodeInput('');
      setPasswordInput('');
      if (data.mode === 'github' || data.mode === 'local') setStorageMode(data.mode);
      setAuthenticated(true);
    } catch {
      setLoginError('Errore di rete durante la verifica.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/studio/auth', { method: 'DELETE' });
    setAuthenticated(false);
    setArticles([]);
    setReferences([]);
    setProfile(null);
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
    return marked.parse(currentLoc.body || '', { gfm: true }) as string;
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
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/studio/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl: reader.result, folder: 'covers' }),
        });
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Upload fallito');
        setCovers((prev) => Array.from(new Set([...prev, json.url])));
        setActiveArticle((prev) => ({
          ...prev,
          shared: { ...prev.shared, coverImage: json.url },
        }));
        notify('ok', `Copertina caricata: ${json.url}`, json.commitUrl);
      } catch (err: any) {
        notify('err', err?.message || 'Errore upload immagine');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInline(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/studio/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl: reader.result, folder: 'uploads' }),
        });
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Upload immagine fallito');
        const altLabel =
          currentLang === 'it' ? 'Didascalia immagine' : 'Image caption';
        insertSnippet(`\n\n![${altLabel}](${json.url})\n\n`);
        notify('ok', `Immagine inserita nel testo: ${json.url}`, json.commitUrl);
      } catch (err: any) {
        notify('err', err?.message || 'Errore upload immagine');
      } finally {
        setUploadingInline(false);
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const saveArticle = async () => {
    const mode = activeArticle.mode;
    if ((mode === 'it' || mode === 'both') && (!activeArticle.it.title.trim() || !activeArticle.it.abstract.trim())) {
      setEditingLangTab('it');
      notify('err', 'Compila almeno Titolo e Abstract nella scheda Italiano (ITA).');
      return;
    }
    if ((mode === 'en' || mode === 'both') && (!activeArticle.en.title.trim() || !activeArticle.en.abstract.trim())) {
      setEditingLangTab('en');
      notify('err', 'Compila almeno Title e Abstract nella scheda English (ENG).');
      return;
    }

    setSaving(true);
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
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio');

      await loadAll(json.translationKey);
      const msg =
        json.mode === 'github'
          ? activeArticle.shared.draft
            ? 'Bozza salvata sul repository privato GitHub (non apparirà sul sito pubblico).'
            : 'Pubblicato su GitHub! Netlify aggiornerà automaticamente il sito in ~30–60 secondi.'
          : activeArticle.shared.draft
            ? 'Bozza salvata su disco locale (nascosta sul sito pubblico).'
            : 'Articolo salvato su disco locale.';
      notify('ok', msg, json.commitUrl);
    } catch (err: any) {
      notify('err', err?.message || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const deleteArticle = async () => {
    if (!activeArticle.originalSlugs.it && !activeArticle.originalSlugs.en) return;
    const label = activeArticle.it.title || activeArticle.en.title || activeArticle.translationKey;
    if (!window.confirm(`Eliminare definitivamente "${label}" (in tutte le lingue collegate)?`)) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/studio/article', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slugs: activeArticle.originalSlugs }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore eliminazione');
      setActiveArticle(emptyUnifiedArticle('it'));
      setTagsInput('');
      await loadAll();
      notify('ok', 'Articolo eliminato.', json.commitUrl);
    } catch (err: any) {
      notify('err', err?.message || 'Errore eliminazione');
    } finally {
      setSaving(false);
    }
  };

  const saveReference = async () => {
    const slug = slugifyClient(activeRef.slug || activeRef.frontmatter.title);
    if (!slug || !activeRef.frontmatter.title.trim() || !activeRef.frontmatter.author.trim()) {
      notify('err', 'Inserisci almeno titolo e autore della scheda.');
      return;
    }
    setSaving(true);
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
        setAuthenticated(false);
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
      await loadAll();
      notify(
        'ok',
        json.mode === 'github'
          ? 'Scheda Biblioteca pubblicata su GitHub (Netlify aggiornerà il sito in ~30–60s).'
          : `Scheda Biblioteca salvata (${json.lang}/${json.slug}.md)`,
        json.commitUrl
      );
    } catch (err: any) {
      notify('err', err?.message || 'Errore salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const deleteReference = async () => {
    if (!activeRef.originalSlug) return;
    if (!window.confirm(`Eliminare la scheda "${activeRef.frontmatter.title}"?`)) return;
    setSaving(true);
    try {
      const res = await fetch('/api/studio/reference', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: activeRef.originalSlug, lang: activeRef.originalLang }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      setActiveRef(emptyReference('it'));
      setRefTagsInput('');
      await loadAll();
      notify('ok', 'Scheda eliminata.', json.commitUrl);
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch('/api/studio/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio profilo');
      notify(
        'ok',
        json.mode === 'github'
          ? 'Profilo salvato su GitHub! Netlify aggiornerà il sito in ~30–60s.'
          : 'Profilo e ricerca dottorale aggiornati su disco.',
        json.commitUrl
      );
    } catch (err: any) {
      notify('err', err?.message || 'Errore salvataggio profilo');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--ink-primary)',
  };

  if (!authChecked) {
    return (
      <div className="py-24 text-center font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
        Verifica sessione in corso...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto my-10 sm:my-16">
        <div
          className="border p-7 sm:p-9 space-y-6"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            boxShadow: 'var(--shadow-subtle)',
          }}
        >
          <div className="space-y-2 text-center pb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="inline-flex items-center justify-center w-10 h-10 border mb-2" style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}>
              <Lock className="w-4 h-4" />
            </div>
            <div className="font-mono-meta text-[10px] uppercase tracking-[0.22em]" style={{ color: 'var(--accent-gold)' }}>
              Accesso Riservato
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-normal">Studio Editoriale</h1>
          </div>

          {!authConfigured && (
            <div
              className="border p-3 text-xs font-mono-meta"
              style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
            >
              Server non ancora configurato: imposta STUDIO_ACCESS_CODE e STUDIO_PASSWORD nelle Environment Variables.
            </div>
          )}

          {loginError && (
            <div
              className="border p-3 text-xs font-mono-meta"
              style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--ink-muted)' }}>
                Codice di accesso
              </span>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border text-sm font-mono-meta tracking-[0.2em] outline-none focus:border-[var(--accent-gold)]"
                style={inputStyle}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--ink-muted)' }}>
                Password
              </span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 border text-sm outline-none focus:border-[var(--accent-gold)]"
                style={inputStyle}
              />
            </label>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer font-mono-meta text-xs" style={{ color: 'var(--ink-secondary)' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Resta connesso per 7 giorni su questo dispositivo</span>
            </label>

            <button
              type="submit"
              disabled={loggingIn || !authConfigured}
              className="cursor-pointer w-full font-mono-meta text-xs uppercase tracking-[0.18em] py-3 border transition-colors mt-2"
              style={{
                borderColor: 'var(--accent-gold)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold-bright)',
              }}
            >
              {loggingIn ? 'Verifica in corso...' : 'Accedi allo Studio →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredArticles = articles.filter((a) => {
    if (articleFilter === 'drafts') return a.shared.draft;
    if (articleFilter === 'published') return !a.shared.draft;
    return true;
  });

  const filteredRefs = references.filter((r) => refLangFilter === 'all' || r.lang === refLangFilter);

  return (
    <div className="space-y-6">
      <div
        className="border p-5 flex flex-wrap items-center justify-between gap-4"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5 font-mono-meta text-[11px] uppercase tracking-[0.18em]" style={{ color: 'var(--accent-gold)' }}>
            <span>✦ Studio Editoriale</span>
            <span className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
              {storageMode === 'github' ? (
                <>
                  <Cloud className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
                  Online (GitHub → Netlify)
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
                  Locale (Disco)
                </>
              )}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-normal">Gestione Contenuti</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'articles', label: 'Articoli', icon: FileText },
              { id: 'library', label: 'Biblioteca', icon: BookOpen },
              { id: 'profile', label: 'Profilo & Ricerca', icon: User },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="cursor-pointer inline-flex items-center gap-2 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border transition-colors"
                style={{
                  borderColor: active ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                  color: active ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-3 py-2 border transition-colors"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
            title="Disconnetti sessione"
          >
            <LogOut className="w-3.5 h-3.5" />
            Esci
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className="border px-4 py-3 font-mono-meta text-xs flex flex-wrap items-center justify-between gap-2"
          style={{
            borderColor: statusMsg.type === 'ok' ? 'var(--accent-sage)' : 'var(--accent-crimson)',
            backgroundColor: 'var(--bg-surface)',
            color: statusMsg.type === 'ok' ? 'var(--accent-sage)' : 'var(--accent-crimson)',
          }}
        >
          <span>{statusMsg.text}</span>
          {statusMsg.link && (
            <a
              href={statusMsg.link}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
              style={{ color: 'var(--accent-gold-bright)' }}
            >
              Vedi commit GitHub ↗
            </a>
          )}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
          Caricamento archivio...
        </div>
      ) : null}

      {!loading && tab === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside
            className="lg:col-span-3 border p-4 space-y-4"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={() => {
                setActiveArticle(emptyUnifiedArticle('it'));
                setEditingLangTab('it');
                setTagsInput('');
              }}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-2 border"
              style={{
                borderColor: 'var(--accent-gold)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold-bright)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Nuovo Articolo
            </button>

            <div className="flex gap-1 font-mono-meta text-[10px]">
              {(
                [
                  { id: 'all', label: 'Tutti' },
                  { id: 'published', label: 'Pubbl.' },
                  { id: 'drafts', label: 'Bozze' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setArticleFilter(f.id)}
                  className="cursor-pointer flex-1 py-1 uppercase border"
                  style={{
                    borderColor: articleFilter === f.id ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    color: articleFilter === f.id ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <ul className="space-y-1.5 max-h-[68vh] overflow-y-auto pr-1">
              {filteredArticles.map((art) => {
                const isSelected = activeArticle.translationKey === art.translationKey;
                const modeBadge = art.mode === 'both' ? 'ITA & ENG' : art.mode === 'it' ? 'ITA' : 'ENG';
                return (
                  <li key={art.translationKey}>
                    <button
                      type="button"
                      onClick={() => selectArticle(art)}
                      className="cursor-pointer w-full text-left p-2.5 border transition-colors"
                      style={{
                        borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-subtle)',
                        backgroundColor: isSelected ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1 font-mono-meta text-[10px] uppercase">
                        <span style={{ color: 'var(--accent-gold)' }}>{modeBadge}</span>
                        <div className="flex items-center gap-1.5">
                          {art.shared.draft && (
                            <span
                              className="px-1.5 py-0.2 border text-[9px]"
                              style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold-bright)' }}
                            >
                              BOZZA
                            </span>
                          )}
                          <span style={{ color: 'var(--ink-muted)' }}>{art.shared.date}</span>
                        </div>
                      </div>
                      <div className="font-display text-base leading-snug mt-0.5 line-clamp-2">
                        {art.it.title || art.en.title}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div
            className="lg:col-span-9 border p-5 sm:p-7 space-y-6"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 font-mono-meta text-[11px] uppercase tracking-[0.12em]">
                  <span style={{ color: 'var(--accent-gold)' }}>Lingue:</span>
                  <select
                    value={activeArticle.mode}
                    onChange={(e) => {
                      const nextMode = e.target.value as ArticleLangMode;
                      setActiveArticle((prev) => ({ ...prev, mode: nextMode }));
                      if (nextMode === 'en') setEditingLangTab('en');
                      if (nextMode === 'it') setEditingLangTab('it');
                    }}
                    className="cursor-pointer px-3 py-1.5 border font-mono-meta text-xs uppercase"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--accent-gold)',
                      color: 'var(--accent-gold-bright)',
                    }}
                  >
                    <option value="it">ITA (Solo Italiano)</option>
                    <option value="en">ENG (Solo Inglese)</option>
                    <option value="both">ITA &amp; ENG (Bilingue)</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-mono-meta text-xs px-2.5 py-1.5 border" style={{ borderColor: activeArticle.shared.draft ? 'var(--accent-gold)' : 'var(--border-subtle)' }}>
                  <input
                    type="checkbox"
                    checked={activeArticle.shared.draft}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, draft: e.target.checked },
                      }))
                    }
                  />
                  <span style={{ color: activeArticle.shared.draft ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)' }}>
                    Bozza privata
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!activeArticle.shared.draft && (activeArticle.originalSlugs.it || activeArticle.originalSlugs.en) && (
                  <a
                    href={
                      currentLang === 'it' && activeArticle.originalSlugs.it
                        ? `/it/scritti/${activeArticle.originalSlugs.it}`
                        : activeArticle.originalSlugs.en
                          ? `/en/writings/${activeArticle.originalSlugs.en}`
                          : `/it/scritti/${activeArticle.originalSlugs.it}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.12em] px-3 py-1.5 border"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                  >
                    Apri <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {(activeArticle.originalSlugs.it || activeArticle.originalSlugs.en) && (
                  <button
                    type="button"
                    onClick={deleteArticle}
                    className="cursor-pointer inline-flex items-center gap-1 font-mono-meta text-[11px] uppercase px-3 py-1.5 border"
                    style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Elimina
                  </button>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={saveArticle}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-4 py-1.5 border"
                  style={{
                    borderColor: 'var(--accent-gold)',
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold-bright)',
                  }}
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving
                    ? 'Salvataggio...'
                    : storageMode === 'github'
                      ? activeArticle.shared.draft
                        ? 'Salva Bozza Online'
                        : 'Pubblica Online'
                      : activeArticle.shared.draft
                        ? 'Salva Bozza'
                        : 'Salva su Disco'}
                </button>
              </div>
            </div>

            <div className="border p-4 space-y-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
              <div className="font-mono-meta text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
                Impostazioni Condivise (categorie e stati tradotti automaticamente sul sito)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Ambito / Categoria</span>
                  <select
                    value={activeArticle.shared.category}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, category: e.target.value as any },
                      }))
                    }
                    className="w-full px-2.5 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  >
                    <option value="filosofia-del-diritto">Filosofia del Diritto</option>
                    <option value="filosofia">Filosofia</option>
                    <option value="diritto">Diritto</option>
                    <option value="sci-fi">Sci-Fi</option>
                    <option value="fantasy">Fantasy</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Stato Epistemico</span>
                  <select
                    value={activeArticle.shared.status}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, status: e.target.value as any },
                      }))
                    }
                    className="w-full px-2.5 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  >
                    <option value="saggio">Saggio</option>
                    <option value="indagine">Indagine</option>
                    <option value="frammento">Frammento</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Data</span>
                  <input
                    type="date"
                    value={activeArticle.shared.date}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, date: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Aggiornato il</span>
                  <input
                    type="date"
                    value={activeArticle.shared.updatedDate}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, updatedDate: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <label className="block space-y-1 md:col-span-5">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Copertina Opzionale (vuoto = pura tipografia)
                  </span>
                  <select
                    value={activeArticle.shared.coverImage}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, coverImage: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  >
                    <option value="">— Nessuna copertina —</option>
                    {covers.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="md:col-span-2">
                  <label
                    className="cursor-pointer w-full inline-flex items-center justify-center gap-1.5 font-mono-meta text-[10px] uppercase px-2.5 py-2 border"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-gold)' }}
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Carica
                    <input type="file" accept=".png,.jpg,.jpeg,.webp,.svg" onChange={handleCoverUpload} className="hidden" />
                  </label>
                </div>

                <label className="block space-y-1 md:col-span-3">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Tag (virgola)</span>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="kelsen, diritto"
                    className="w-full px-2.5 py-2 border text-xs font-mono-meta outline-none"
                    style={inputStyle}
                  />
                </label>

                <label className="flex items-center gap-2 md:col-span-2 py-2 cursor-pointer font-mono-meta text-[11px]">
                  <input
                    type="checkbox"
                    checked={activeArticle.shared.featured}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        shared: { ...prev.shared, featured: e.target.checked },
                      }))
                    }
                  />
                  <span>In evidenza</span>
                </label>
              </div>
            </div>

            {activeArticle.mode === 'both' && (
              <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
                {(['it', 'en'] as const).map((l) => {
                  const active = editingLangTab === l;
                  const filled = Boolean(activeArticle[l].title.trim() && activeArticle[l].abstract.trim());
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setEditingLangTab(l)}
                      className="cursor-pointer font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border flex items-center gap-2"
                      style={{
                        borderColor: active ? 'var(--accent-gold)' : 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                        color: active ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                      }}
                    >
                      <span>{l === 'it' ? 'Versione Italiana (ITA)' : 'English Version (ENG)'}</span>
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: filled ? 'var(--accent-sage)' : 'var(--ink-muted)' }}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1 md:col-span-2">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  {currentLang === 'it' ? 'Titolo (ITA) *' : 'Title (ENG) *'}
                </span>
                <input
                  type="text"
                  value={currentLoc.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    updateCurrentLoc({
                      title,
                      slug: activeArticle.originalSlugs[currentLang] ? currentLoc.slug : slugifyClient(title),
                    });
                  }}
                  className="w-full px-3 py-2 border text-base font-display outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  {currentLang === 'it' ? 'Sottotitolo (opzionale)' : 'Subtitle (optional)'}
                </span>
                <input
                  type="text"
                  value={currentLoc.subtitle}
                  onChange={(e) => updateCurrentLoc({ subtitle: e.target.value })}
                  className="w-full px-3 py-2 border text-sm outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Slug URL ({currentLang.toUpperCase()})
                </span>
                <input
                  type="text"
                  value={currentLoc.slug}
                  onChange={(e) => updateCurrentLoc({ slug: e.target.value })}
                  className="w-full px-3 py-2 border text-xs font-mono-meta outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block space-y-1 md:col-span-2">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Abstract ({currentLang.toUpperCase()}) *
                </span>
                <textarea
                  rows={2}
                  value={currentLoc.abstract}
                  onChange={(e) => updateCurrentLoc({ abstract: e.target.value })}
                  className="w-full px-3 py-2 border text-sm outline-none"
                  style={inputStyle}
                />
              </label>

              {activeArticle.shared.coverImage && (
                <label className="block space-y-1 md:col-span-2">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                    {currentLang === 'it' ? 'Didascalia Copertina (opzionale)' : 'Cover Caption (optional)'}
                  </span>
                  <input
                    type="text"
                    value={currentLoc.coverCaption}
                    onChange={(e) => updateCurrentLoc({ coverCaption: e.target.value })}
                    className="w-full px-3 py-2 border text-xs outline-none"
                    style={inputStyle}
                  />
                </label>
              )}

              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-2.5 border p-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="md:col-span-3 font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                  {currentLang === 'it' ? 'Epigrafe iniziale (opzionale)' : 'Opening Epigraph (optional)'}
                </div>
                <input
                  type="text"
                  placeholder={currentLang === 'it' ? 'Citazione' : 'Quote'}
                  value={currentLoc.epigraph.quote}
                  onChange={(e) =>
                    updateCurrentLoc({ epigraph: { ...currentLoc.epigraph, quote: e.target.value } })
                  }
                  className="md:col-span-3 px-3 py-1.5 border text-sm outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder={currentLang === 'it' ? 'Autore epigrafe' : 'Epigraph author'}
                  value={currentLoc.epigraph.author}
                  onChange={(e) =>
                    updateCurrentLoc({ epigraph: { ...currentLoc.epigraph, author: e.target.value } })
                  }
                  className="px-3 py-1.5 border text-xs outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder={currentLang === 'it' ? 'Opera / Fonte (opzionale)' : 'Source / Work (optional)'}
                  value={currentLoc.epigraph.source}
                  onChange={(e) =>
                    updateCurrentLoc({ epigraph: { ...currentLoc.epigraph, source: e.target.value } })
                  }
                  className="md:col-span-2 px-3 py-1.5 border text-xs outline-none"
                  style={inputStyle}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                    Testo Markdown ({currentLang.toUpperCase()})
                  </span>
                  <button
                    type="button"
                    onClick={insertMarginalia}
                    className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-gold)' }}
                  >
                    + Glossa / Marginalia [^n]
                  </button>
                  <label
                    className="cursor-pointer inline-flex items-center gap-1 font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-gold)' }}
                  >
                    <ImageIcon className="w-3 h-3" />
                    {uploadingInline ? 'Caricamento...' : '+ Immagine nel testo'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.svg"
                      disabled={uploadingInline}
                      onChange={handleInlineImageUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => insertSnippet('\n\n## Titolo Sezione\n\n')}
                    className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                  >
                    + Sezione
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('\n\n> Citazione in blocco.\n\n')}
                    className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                  >
                    + Citazione
                  </button>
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
                      ? 'Scrivi il tuo articolo in Markdown. Usa [^1] per inserire glosse a margine...'
                      : 'Write your essay in Markdown. Use [^1] to insert marginalia notes...'
                  }
                  className="w-full p-4 border font-mono-meta text-xs leading-relaxed outline-none"
                  style={inputStyle}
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

            <div className="border p-4 sm:p-5 space-y-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-meta text-[11px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
                    Riferimenti Bibliografici &amp; Successivi ({activeArticle.shared.references.length})
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    Condivisi tra le versioni dell&apos;articolo. La data segnala i riferimenti aggiunti successivamente.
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
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-1.5 border"
                  style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold-bright)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi Riferimento
                </button>
              </div>

              <div className="space-y-3">
                {activeArticle.shared.references.map((ref, idx) => (
                  <div
                    key={idx}
                    className="border p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <input
                      type="text"
                      placeholder="Autore *"
                      value={ref.author}
                      onChange={(e) => {
                        const list = [...activeArticle.shared.references];
                        list[idx] = { ...list[idx], author: e.target.value };
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="md:col-span-4 px-2.5 py-1.5 border text-xs outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Titolo opera / articolo *"
                      value={ref.title}
                      onChange={(e) => {
                        const list = [...activeArticle.shared.references];
                        list[idx] = { ...list[idx], title: e.target.value };
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="md:col-span-5 px-2.5 py-1.5 border text-xs outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Anno"
                      value={ref.year || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.shared.references];
                        list[idx] = { ...list[idx], year: e.target.value };
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="md:col-span-2 px-2.5 py-1.5 border text-xs font-mono-meta outline-none"
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const list = activeArticle.shared.references.filter((_, i) => i !== idx);
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="cursor-pointer md:col-span-1 flex items-center justify-center border"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                      title="Rimuovi riferimento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <input
                      type="text"
                      placeholder="Nota critica o commento (opzionale)"
                      value={ref.note || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.shared.references];
                        list[idx] = { ...list[idx], note: e.target.value };
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="md:col-span-6 px-2.5 py-1.5 border text-xs outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="URL / DOI (opzionale)"
                      value={ref.url || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.shared.references];
                        list[idx] = { ...list[idx], url: e.target.value };
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="md:col-span-4 px-2.5 py-1.5 border text-xs font-mono-meta outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Aggiunto il (YYYY-MM-DD)"
                      value={ref.addedDate || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.shared.references];
                        list[idx] = { ...list[idx], addedDate: e.target.value };
                        setActiveArticle((p) => ({ ...p, shared: { ...p.shared, references: list } }));
                      }}
                      className="md:col-span-2 px-2.5 py-1.5 border text-xs font-mono-meta outline-none"
                      style={inputStyle}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!loading && tab === 'library' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside
            className="lg:col-span-3 border p-4 space-y-4"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={() => {
                setActiveRef(emptyReference('it'));
                setRefTagsInput('');
              }}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-2 border"
              style={{
                borderColor: 'var(--accent-gold)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold-bright)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Nuova Scheda Biblioteca
            </button>

            <div className="flex gap-1 font-mono-meta text-[10px]">
              {(['all', 'it', 'en'] as const).map((lf) => (
                <button
                  key={lf}
                  type="button"
                  onClick={() => setRefLangFilter(lf)}
                  className="cursor-pointer flex-1 py-1 uppercase border"
                  style={{
                    borderColor: refLangFilter === lf ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    color: refLangFilter === lf ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
                  }}
                >
                  {lf}
                </button>
              ))}
            </div>

            <ul className="space-y-1.5 max-h-[68vh] overflow-y-auto pr-1">
              {filteredRefs.map((ref) => {
                const isSelected = activeRef.originalSlug === ref.slug && activeRef.originalLang === ref.lang;
                return (
                  <li key={`${ref.lang}/${ref.slug}`}>
                    <button
                      type="button"
                      onClick={() => selectRef(ref)}
                      className="cursor-pointer w-full text-left p-2.5 border"
                      style={{
                        borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-subtle)',
                        backgroundColor: isSelected ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                      }}
                    >
                      <div className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--accent-gold)' }}>
                        {ref.lang} · {ref.frontmatter.author} ({ref.frontmatter.year})
                      </div>
                      <div className="font-display text-base leading-snug mt-0.5">{ref.frontmatter.title}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div
            className="lg:col-span-9 border p-5 sm:p-7 space-y-5"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
                {activeRef.originalSlug
                  ? `src/content/references/${activeRef.originalLang}/${activeRef.originalSlug}.md`
                  : 'Nuova scheda Biblioteca'}
              </span>
              <div className="flex items-center gap-2">
                {activeRef.originalSlug && (
                  <button
                    type="button"
                    onClick={deleteReference}
                    className="cursor-pointer inline-flex items-center gap-1 font-mono-meta text-[11px] uppercase px-3 py-1.5 border"
                    style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Elimina
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveReference}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-4 py-1.5 border"
                  style={{
                    borderColor: 'var(--accent-gold)',
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold-bright)',
                  }}
                >
                  <Save className="w-3.5 h-3.5" />
                  Salva Scheda
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Titolo opera / concetto *"
                value={activeRef.frontmatter.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setActiveRef((prev) => ({
                    ...prev,
                    slug: prev.originalSlug ? prev.slug : slugifyClient(title),
                    frontmatter: { ...prev.frontmatter, title },
                  }));
                }}
                className="md:col-span-2 px-3 py-2 border font-display text-lg outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Autore *"
                value={activeRef.frontmatter.author}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, author: e.target.value } }))
                }
                className="px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Anno *"
                value={activeRef.frontmatter.year}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, year: e.target.value } }))
                }
                className="px-3 py-2 border text-sm font-mono-meta outline-none"
                style={inputStyle}
              />
              <div className="grid grid-cols-3 gap-2 md:col-span-2">
                <select
                  value={activeRef.lang}
                  onChange={(e) =>
                    setActiveRef((p) => ({
                      ...p,
                      lang: e.target.value as 'it' | 'en',
                      frontmatter: { ...p.frontmatter, lang: e.target.value as 'it' | 'en' },
                    }))
                  }
                  className="px-2 py-2 border text-xs font-mono-meta"
                  style={inputStyle}
                >
                  <option value="it">IT</option>
                  <option value="en">EN</option>
                </select>
                <select
                  value={activeRef.frontmatter.kind}
                  onChange={(e) =>
                    setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, kind: e.target.value as any } }))
                  }
                  className="px-2 py-2 border text-xs font-mono-meta"
                  style={inputStyle}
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
                  className="px-2 py-2 border text-xs font-mono-meta"
                  style={inputStyle}
                >
                  <option value="filosofia-del-diritto">Filosofia del Diritto</option>
                  <option value="filosofia">Filosofia</option>
                  <option value="diritto">Diritto</option>
                  <option value="sci-fi">Sci-Fi</option>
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
                className="px-3 py-2 border text-xs outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="ISBN / DOI / Riferimento (opzionale)"
                value={activeRef.frontmatter.identifier || ''}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, identifier: e.target.value } }))
                }
                className="px-3 py-2 border text-xs font-mono-meta outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Sintesi breve *"
                value={activeRef.frontmatter.summary}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, summary: e.target.value } }))
                }
                className="md:col-span-2 px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
              <textarea
                rows={2}
                placeholder="Passaggio chiave / Citazione (opzionale)"
                value={activeRef.frontmatter.keyQuote || ''}
                onChange={(e) =>
                  setActiveRef((p) => ({ ...p, frontmatter: { ...p.frontmatter, keyQuote: e.target.value } }))
                }
                className="md:col-span-2 px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Tag separati da virgola"
                value={refTagsInput}
                onChange={(e) => setRefTagsInput(e.target.value)}
                className="md:col-span-2 px-3 py-2 border text-xs font-mono-meta outline-none"
                style={inputStyle}
              />
              <textarea
                rows={10}
                placeholder="Note di lettura e commento filosofico in Markdown..."
                value={activeRef.body}
                onChange={(e) => setActiveRef((p) => ({ ...p, body: e.target.value }))}
                className="md:col-span-2 p-3 border text-xs font-mono-meta outline-none"
                style={inputStyle}
              />
            </div>
          </div>
        </div>
      )}

      {!loading && tab === 'profile' && profile && (
        <div
          className="border p-6 space-y-6"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2">
              {(['it', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setProfileLangTab(l)}
                  className="cursor-pointer font-mono-meta text-xs uppercase px-3 py-1.5 border"
                  style={{
                    borderColor: profileLangTab === l ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    color: profileLangTab === l ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                  }}
                >
                  Testi {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={saveProfile}
              className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border"
              style={{
                borderColor: 'var(--accent-gold)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold-bright)',
              }}
            >
              <Save className="w-3.5 h-3.5" />
              Salva Profilo
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Titolo del Sito</span>
              <input
                type="text"
                value={profile.siteTitle}
                onChange={(e) => setProfile({ ...profile, siteTitle: e.target.value })}
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Nome Autore</span>
              <input
                type="text"
                value={profile.authorName}
                onChange={(e) => setProfile({ ...profile, authorName: e.target.value })}
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Email</span>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-3 py-2 border text-sm font-mono-meta outline-none"
                style={inputStyle}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <label className="block space-y-1">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Ruolo ({profileLangTab.toUpperCase()})</span>
              <input
                type="text"
                value={profile[profileLangTab].role}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    [profileLangTab]: { ...profile[profileLangTab], role: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Affiliazione ({profileLangTab.toUpperCase()})</span>
              <input
                type="text"
                value={profile[profileLangTab].affiliation}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    [profileLangTab]: { ...profile[profileLangTab], affiliation: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Dichiarazione Hero ({profileLangTab.toUpperCase()})</span>
              <textarea
                rows={2}
                value={profile[profileLangTab].heroStatement}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    [profileLangTab]: { ...profile[profileLangTab], heroStatement: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                Biografia (un paragrafo per riga vuota)
              </span>
              <textarea
                rows={4}
                value={profile[profileLangTab].bio.join('\n\n')}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    [profileLangTab]: {
                      ...profile[profileLangTab],
                      bio: e.target.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
                    },
                  })
                }
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--accent-gold)' }}>
                Titolo Tesi di Dottorato ({profileLangTab.toUpperCase()})
              </span>
              <input
                type="text"
                value={profile[profileLangTab].phd.title}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    [profileLangTab]: {
                      ...profile[profileLangTab],
                      phd: { ...profile[profileLangTab].phd, title: e.target.value },
                    },
                  })
                }
                className="w-full px-3 py-2 border text-base font-display outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                Abstract Tesi ({profileLangTab.toUpperCase()})
              </span>
              <textarea
                rows={4}
                value={profile[profileLangTab].phd.abstract}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    [profileLangTab]: {
                      ...profile[profileLangTab],
                      phd: { ...profile[profileLangTab].phd, abstract: e.target.value },
                    },
                  })
                }
                className="w-full px-3 py-2 border text-sm outline-none"
                style={inputStyle}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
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

interface StudioArticle {
  slug: string;
  lang: 'it' | 'en';
  originalSlug?: string;
  originalLang?: 'it' | 'en';
  frontmatter: {
    title: string;
    subtitle?: string;
    lang: 'it' | 'en';
    translationKey: string;
    date: string;
    updatedDate?: string;
    category: 'filosofia-del-diritto' | 'filosofia' | 'diritto' | 'sci-fi' | 'fantasy';
    status: 'frammento' | 'indagine' | 'saggio';
    featured: boolean;
    abstract: string;
    coverImage?: string;
    coverCaption?: string;
    epigraph?: { quote: string; author: string; source?: string };
    tags: string[];
    references: ArticleReference[];
  };
  body: string;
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

function emptyArticle(lang: 'it' | 'en' = 'it'): StudioArticle {
  return {
    slug: '',
    lang,
    frontmatter: {
      title: '',
      subtitle: '',
      lang,
      translationKey: '',
      date: todayIso(),
      updatedDate: '',
      category: 'filosofia-del-diritto',
      status: 'saggio',
      featured: false,
      abstract: '',
      coverImage: '',
      coverCaption: '',
      epigraph: { quote: '', author: '', source: '' },
      tags: [],
      references: [],
    },
    body: '',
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

export default function StudioApp({ isDev }: { isDev: boolean }) {
  const [tab, setTab] = useState<StudioTab>('articles');
  const [loading, setLoading] = useState(isDev);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [articles, setArticles] = useState<StudioArticle[]>([]);
  const [references, setReferences] = useState<StudioReference[]>([]);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [covers, setCovers] = useState<string[]>([]);

  const [langFilter, setLangFilter] = useState<'all' | 'it' | 'en'>('all');
  const [activeArticle, setActiveArticle] = useState<StudioArticle>(emptyArticle('it'));
  const [tagsInput, setTagsInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [activeRef, setActiveRef] = useState<StudioReference>(emptyReference('it'));
  const [refTagsInput, setRefTagsInput] = useState('');

  const [profileLangTab, setProfileLangTab] = useState<'it' | 'en'>('it');
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/studio/content');
      if (!res.ok) throw new Error('Impossibile caricare i contenuti dello Studio');
      const data = await res.json();
      const loadedArticles: StudioArticle[] = (data.articles || []).map((a: any) => ({
        ...a,
        originalSlug: a.slug,
        originalLang: a.lang,
        frontmatter: {
          ...emptyArticle(a.lang).frontmatter,
          ...a.frontmatter,
          epigraph: a.frontmatter?.epigraph || { quote: '', author: '', source: '' },
          tags: Array.isArray(a.frontmatter?.tags) ? a.frontmatter.tags : [],
          references: Array.isArray(a.frontmatter?.references) ? a.frontmatter.references : [],
        },
      }));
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

      setArticles(loadedArticles);
      setReferences(loadedRefs);
      setProfile(data.profile || null);
      setCovers(data.covers || []);

      if (loadedArticles.length > 0 && !activeArticle.slug) {
        selectArticle(loadedArticles[0]);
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
    if (isDev) loadAll();
  }, [isDev]);

  const selectArticle = (art: StudioArticle) => {
    setActiveArticle(JSON.parse(JSON.stringify(art)));
    setTagsInput((art.frontmatter.tags || []).join(', '));
  };

  const selectRef = (r: StudioReference) => {
    setActiveRef(JSON.parse(JSON.stringify(r)));
    setRefTagsInput((r.frontmatter.tags || []).join(', '));
  };

  const previewHtml = useMemo(() => {
    return marked.parse(activeArticle.body || '', { gfm: true }) as string;
  }, [activeArticle.body]);

  const insertMarginalia = () => {
    const body = activeArticle.body || '';
    const matches = Array.from(body.matchAll(/\[\^(\d+)\]/g)).map((m) => Number(m[1]));
    const nextNum = matches.length ? Math.max(...matches) + 1 : 1;
    const ta = bodyTextareaRef.current;
    const pos = ta ? ta.selectionStart : body.length;
    const before = body.slice(0, pos);
    const after = body.slice(pos);
    const updated = `${before}[^${nextNum}]${after}\n\n[^${nextNum}]: Inserisci qui la glossa a margine.`;
    setActiveArticle((prev) => ({ ...prev, body: updated }));
  };

  const insertSnippet = (snippet: string) => {
    const body = activeArticle.body || '';
    const ta = bodyTextareaRef.current;
    const pos = ta ? ta.selectionStart : body.length;
    const updated = `${body.slice(0, pos)}${snippet}${body.slice(pos)}`;
    setActiveArticle((prev) => ({ ...prev, body: updated }));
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
          body: JSON.stringify({ filename: file.name, dataUrl: reader.result }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Upload fallito');
        setCovers((prev) => Array.from(new Set([...prev, json.url])));
        setActiveArticle((prev) => ({
          ...prev,
          frontmatter: { ...prev.frontmatter, coverImage: json.url },
        }));
        notify('ok', `Copertina caricata: ${json.url}`);
      } catch (err: any) {
        notify('err', err?.message || 'Errore upload immagine');
      }
    };
    reader.readAsDataURL(file);
  };

  const saveArticle = async () => {
    const slug = slugifyClient(activeArticle.slug || activeArticle.frontmatter.title);
    if (!slug || !activeArticle.frontmatter.title.trim()) {
      notify('err', 'Inserisci almeno il titolo dello scritto.');
      return;
    }
    setSaving(true);
    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const payload = {
        slug,
        lang: activeArticle.lang,
        originalSlug: activeArticle.originalSlug,
        originalLang: activeArticle.originalLang,
        frontmatter: {
          ...activeArticle.frontmatter,
          lang: activeArticle.lang,
          translationKey: activeArticle.frontmatter.translationKey.trim() || slug,
          tags: parsedTags,
        },
        body: activeArticle.body,
      };
      const res = await fetch('/api/studio/article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio');
      setActiveArticle((prev) => ({
        ...prev,
        slug: json.slug,
        originalSlug: json.slug,
        originalLang: json.lang,
      }));
      await loadAll();
      notify('ok', `Articolo salvato in src/content/articles/${json.lang}/${json.slug}.md`);
    } catch (err: any) {
      notify('err', err?.message || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const deleteArticle = async () => {
    if (!activeArticle.originalSlug) return;
    if (!window.confirm(`Eliminare definitivamente "${activeArticle.frontmatter.title || activeArticle.originalSlug}"?`)) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/studio/article', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: activeArticle.originalSlug, lang: activeArticle.originalLang }),
      });
      if (!res.ok) throw new Error('Impossibile eliminare');
      setActiveArticle(emptyArticle('it'));
      setTagsInput('');
      await loadAll();
      notify('ok', 'Articolo eliminato.');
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
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio scheda');
      setActiveRef((prev) => ({
        ...prev,
        slug: json.slug,
        originalSlug: json.slug,
        originalLang: json.lang,
      }));
      await loadAll();
      notify('ok', `Scheda Biblioteca salvata (${json.lang}/${json.slug}.md)`);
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
      await fetch('/api/studio/reference', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: activeRef.originalSlug, lang: activeRef.originalLang }),
      });
      setActiveRef(emptyReference('it'));
      setRefTagsInput('');
      await loadAll();
      notify('ok', 'Scheda eliminata.');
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
      if (!res.ok) throw new Error('Errore salvataggio profilo');
      notify('ok', 'Profilo e ricerca dottorale aggiornati in src/data/profile.json');
    } catch (err: any) {
      notify('err', err?.message || 'Errore salvataggio profilo');
    } finally {
      setSaving(false);
    }
  };

  const downloadMarkdownTemplate = () => {
    const template = `---
title: "Nuovo Saggio Filosofico"
subtitle: "Sottotitolo opzionale"
lang: "it"
translationKey: "nuovo-saggio"
date: "${todayIso()}"
category: "filosofia-del-diritto"
status: "saggio"
featured: false
abstract: "Breve sintesi della tesi dell'articolo."
tags:
  - filosofia-del-diritto
references:
  - author: "Hans Kelsen"
    title: "Lineamenti di dottrina pura del diritto"
    year: "1934"
    addedDate: "${todayIso()}"
---

Testo del saggio con nota a margine.[^1]

[^1]: Questa glossa comparirà automaticamente nel margine destro su desktop.
`;
    const blob = new Blob([template], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nuovo-saggio.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isDev) {
    return (
      <div
        className="max-w-2xl mx-auto border p-8 sm:p-10 space-y-5"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="font-mono-meta text-xs uppercase tracking-[0.18em]" style={{ color: 'var(--accent-gold)' }}>
          Studio Editoriale Locale
        </div>
        <h1 className="font-display text-4xl font-normal">Modalità Sola Lettura (Build Statica)</h1>
        <p className="font-prose text-lg leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          Lo Studio grafico scrive direttamente i file Markdown e JSON nel repository locale. Per creare o modificare
          articoli, riferimenti e profilo tramite interfaccia grafica, avvia il progetto in locale con{' '}
          <code className="font-mono-meta text-sm px-1.5 py-0.5 border" style={{ borderColor: 'var(--border-subtle)' }}>
            npm run dev
          </code>{' '}
          e apri <code className="font-mono-meta text-sm">/studio</code>.
        </p>
        <button
          type="button"
          onClick={downloadMarkdownTemplate}
          className="cursor-pointer inline-flex items-center gap-2 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2.5 border"
          style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold-bright)' }}
        >
          <Download className="w-4 h-4" />
          Scarica modello .md pronto
        </button>
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--ink-primary)',
  };

  const filteredArticles = articles.filter((a) => langFilter === 'all' || a.lang === langFilter);
  const filteredRefs = references.filter((r) => langFilter === 'all' || r.lang === langFilter);

  return (
    <div className="space-y-6">
      <div
        className="border p-5 flex flex-wrap items-center justify-between gap-4"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div>
          <div className="font-mono-meta text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--accent-gold)' }}>
            ✦ Studio Locale — Scrittura & Archivio Markdown
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-normal mt-0.5">
            Gestione Editoriale
          </h1>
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
        </div>
      </div>

      {statusMsg && (
        <div
          className="border px-4 py-3 font-mono-meta text-xs"
          style={{
            borderColor: statusMsg.type === 'ok' ? 'var(--accent-sage)' : 'var(--accent-crimson)',
            backgroundColor: 'var(--bg-surface)',
            color: statusMsg.type === 'ok' ? 'var(--accent-sage)' : 'var(--accent-crimson)',
          }}
        >
          {statusMsg.text}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
          Caricamento archivio locale...
        </div>
      ) : null}

      {!loading && tab === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside
            className="lg:col-span-3 border p-4 space-y-4"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveArticle(emptyArticle('it'));
                  setTagsInput('');
                }}
                className="cursor-pointer flex-1 inline-flex items-center justify-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-2 border"
                style={{
                  borderColor: 'var(--accent-gold)',
                  backgroundColor: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold-bright)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Nuovo Articolo
              </button>
            </div>

            <div className="flex gap-1 font-mono-meta text-[10px]">
              {(['all', 'it', 'en'] as const).map((lf) => (
                <button
                  key={lf}
                  type="button"
                  onClick={() => setLangFilter(lf)}
                  className="cursor-pointer flex-1 py-1 uppercase border"
                  style={{
                    borderColor: langFilter === lf ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    color: langFilter === lf ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
                  }}
                >
                  {lf}
                </button>
              ))}
            </div>

            <ul className="space-y-1.5 max-h-[68vh] overflow-y-auto pr-1">
              {filteredArticles.map((art) => {
                const isSelected =
                  activeArticle.originalSlug === art.slug && activeArticle.originalLang === art.lang;
                return (
                  <li key={`${art.lang}/${art.slug}`}>
                    <button
                      type="button"
                      onClick={() => selectArticle(art)}
                      className="cursor-pointer w-full text-left p-2.5 border transition-colors"
                      style={{
                        borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-subtle)',
                        backgroundColor: isSelected ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                      }}
                    >
                      <div className="flex items-center justify-between font-mono-meta text-[10px] uppercase" style={{ color: 'var(--accent-gold)' }}>
                        <span>{art.lang}</span>
                        <span style={{ color: 'var(--ink-muted)' }}>{art.frontmatter.date}</span>
                      </div>
                      <div className="font-display text-base leading-snug mt-0.5 line-clamp-2">
                        {art.frontmatter.title}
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
              <div className="font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
                {activeArticle.originalSlug
                  ? `src/content/articles/${activeArticle.originalLang}/${activeArticle.originalSlug}.md`
                  : 'Nuovo file Markdown'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeArticle.originalSlug && (
                  <a
                    href={`/${activeArticle.originalLang}/${activeArticle.originalLang === 'it' ? 'scritti' : 'writings'}/${activeArticle.originalSlug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.12em] px-3 py-1.5 border"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                  >
                    Apri <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {activeArticle.originalSlug && (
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
                  {saving ? 'Salvataggio...' : 'Salva su Disco'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1 md:col-span-2">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Titolo *
                </span>
                <input
                  type="text"
                  value={activeArticle.frontmatter.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setActiveArticle((prev) => ({
                      ...prev,
                      slug: prev.originalSlug ? prev.slug : slugifyClient(title),
                      frontmatter: { ...prev.frontmatter, title },
                    }));
                  }}
                  className="w-full px-3 py-2 border text-base font-display outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block space-y-1 md:col-span-2">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Sottotitolo (opzionale)
                </span>
                <input
                  type="text"
                  value={activeArticle.frontmatter.subtitle || ''}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: { ...prev.frontmatter, subtitle: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border text-sm outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Slug URL
                </span>
                <input
                  type="text"
                  value={activeArticle.slug}
                  onChange={(e) => setActiveArticle((prev) => ({ ...prev, slug: e.target.value }))}
                  className="w-full px-3 py-2 border text-xs font-mono-meta outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Chiave Traduzione (collega IT ↔ EN)
                </span>
                <input
                  type="text"
                  value={activeArticle.frontmatter.translationKey}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: { ...prev.frontmatter, translationKey: e.target.value },
                    }))
                  }
                  placeholder="es. norma-oltre-umano"
                  className="w-full px-3 py-2 border text-xs font-mono-meta outline-none"
                  style={inputStyle}
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Lingua</span>
                  <select
                    value={activeArticle.lang}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        lang: e.target.value as 'it' | 'en',
                        frontmatter: { ...prev.frontmatter, lang: e.target.value as 'it' | 'en' },
                      }))
                    }
                    className="w-full px-2 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  >
                    <option value="it">IT</option>
                    <option value="en">EN</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Ambito</span>
                  <select
                    value={activeArticle.frontmatter.category}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        frontmatter: { ...prev.frontmatter, category: e.target.value as any },
                      }))
                    }
                    className="w-full px-2 py-2 border text-xs font-mono-meta"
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
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Stato</span>
                  <select
                    value={activeArticle.frontmatter.status}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        frontmatter: { ...prev.frontmatter, status: e.target.value as any },
                      }))
                    }
                    className="w-full px-2 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  >
                    <option value="saggio">Saggio</option>
                    <option value="indagine">Indagine</option>
                    <option value="frammento">Frammento</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Data</span>
                  <input
                    type="date"
                    value={activeArticle.frontmatter.date}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        frontmatter: { ...prev.frontmatter, date: e.target.value },
                      }))
                    }
                    className="w-full px-2 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>Aggiornato il</span>
                  <input
                    type="date"
                    value={activeArticle.frontmatter.updatedDate || ''}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        frontmatter: { ...prev.frontmatter, updatedDate: e.target.value },
                      }))
                    }
                    className="w-full px-2 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  />
                </label>
              </div>

              <label className="block space-y-1 md:col-span-2">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Abstract *
                </span>
                <textarea
                  rows={2}
                  value={activeArticle.frontmatter.abstract}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: { ...prev.frontmatter, abstract: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border text-sm outline-none"
                  style={inputStyle}
                />
              </label>

              <div className="md:col-span-2 border p-4 space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                    Copertina Opzionale (lascia vuoto per pura tipografia)
                  </span>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[10px] uppercase px-2.5 py-1 border" style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-gold)' }}>
                    <ImagePlus className="w-3.5 h-3.5" />
                    Carica immagine
                    <input type="file" accept=".png,.jpg,.jpeg,.webp,.svg" onChange={handleCoverUpload} className="hidden" />
                  </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <select
                    value={activeArticle.frontmatter.coverImage || ''}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        frontmatter: { ...prev.frontmatter, coverImage: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border text-xs font-mono-meta"
                    style={inputStyle}
                  >
                    <option value="">— Nessuna copertina (Pura tipografia) —</option>
                    {covers.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Didascalia tavola (opzionale)"
                    value={activeArticle.frontmatter.coverCaption || ''}
                    onChange={(e) =>
                      setActiveArticle((prev) => ({
                        ...prev,
                        frontmatter: { ...prev.frontmatter, coverCaption: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border text-xs outline-none"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3 border p-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="md:col-span-3 font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                  Epigrafe iniziale (opzionale)
                </div>
                <input
                  type="text"
                  placeholder="Citazione"
                  value={activeArticle.frontmatter.epigraph?.quote || ''}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: {
                        ...prev.frontmatter,
                        epigraph: { ...(prev.frontmatter.epigraph || { quote: '', author: '' }), quote: e.target.value },
                      },
                    }))
                  }
                  className="md:col-span-3 px-3 py-2 border text-sm outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="Autore epigrafe"
                  value={activeArticle.frontmatter.epigraph?.author || ''}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: {
                        ...prev.frontmatter,
                        epigraph: { ...(prev.frontmatter.epigraph || { quote: '', author: '' }), author: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 border text-xs outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="Opera / Fonte (opzionale)"
                  value={activeArticle.frontmatter.epigraph?.source || ''}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: {
                        ...prev.frontmatter,
                        epigraph: { ...(prev.frontmatter.epigraph || { quote: '', author: '' }), source: e.target.value },
                      },
                    }))
                  }
                  className="md:col-span-2 px-3 py-2 border text-xs outline-none"
                  style={inputStyle}
                />
              </div>

              <label className="block space-y-1">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                  Tag (separati da virgola)
                </span>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="kelsen, soggettività, diritto"
                  className="w-full px-3 py-2 border text-xs font-mono-meta outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="flex items-center gap-2 pt-5 cursor-pointer font-mono-meta text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(activeArticle.frontmatter.featured)}
                  onChange={(e) =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: { ...prev.frontmatter, featured: e.target.checked },
                    }))
                  }
                />
                <span>Metti in evidenza nella Home</span>
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--accent-gold)' }}>
                    Testo Markdown
                  </span>
                  <button
                    type="button"
                    onClick={insertMarginalia}
                    className="cursor-pointer font-mono-meta text-[10px] uppercase px-2.5 py-1 border"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-gold)' }}
                  >
                    + Glossa / Marginalia [^n]
                  </button>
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
                  value={activeArticle.body}
                  onChange={(e) => setActiveArticle((prev) => ({ ...prev, body: e.target.value }))}
                  placeholder="Scrivi il tuo articolo in Markdown. Usa [^1] per inserire glosse a margine..."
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
                    Riferimenti Bibliografici & Successivi ({activeArticle.frontmatter.references.length})
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    Aggiungi o integra nuovi riferimenti in qualsiasi momento. La data di aggiunta segnala i riferimenti successivi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveArticle((prev) => ({
                      ...prev,
                      frontmatter: {
                        ...prev.frontmatter,
                        references: [
                          ...prev.frontmatter.references,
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
                {activeArticle.frontmatter.references.map((ref, idx) => (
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
                        const list = [...activeArticle.frontmatter.references];
                        list[idx] = { ...list[idx], author: e.target.value };
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
                      }}
                      className="md:col-span-4 px-2.5 py-1.5 border text-xs outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Titolo opera / articolo *"
                      value={ref.title}
                      onChange={(e) => {
                        const list = [...activeArticle.frontmatter.references];
                        list[idx] = { ...list[idx], title: e.target.value };
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
                      }}
                      className="md:col-span-5 px-2.5 py-1.5 border text-xs outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Anno"
                      value={ref.year || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.frontmatter.references];
                        list[idx] = { ...list[idx], year: e.target.value };
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
                      }}
                      className="md:col-span-2 px-2.5 py-1.5 border text-xs font-mono-meta outline-none"
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const list = activeArticle.frontmatter.references.filter((_, i) => i !== idx);
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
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
                        const list = [...activeArticle.frontmatter.references];
                        list[idx] = { ...list[idx], note: e.target.value };
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
                      }}
                      className="md:col-span-6 px-2.5 py-1.5 border text-xs outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="URL / DOI (opzionale)"
                      value={ref.url || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.frontmatter.references];
                        list[idx] = { ...list[idx], url: e.target.value };
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
                      }}
                      className="md:col-span-4 px-2.5 py-1.5 border text-xs font-mono-meta outline-none"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Aggiunto il (YYYY-MM-DD)"
                      value={ref.addedDate || ''}
                      onChange={(e) => {
                        const list = [...activeArticle.frontmatter.references];
                        list[idx] = { ...list[idx], addedDate: e.target.value };
                        setActiveArticle((p) => ({ ...p, frontmatter: { ...p.frontmatter, references: list } }));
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

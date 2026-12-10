import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Cloud,
  Compass,
  ExternalLink,
  FileText,
  HardDrive,
  Layers,
  LogOut,
  User,
} from 'lucide-react';
import {
  ArticlesEditor,
  groupArticlesByTranslationKey,
  type UnifiedArticle,
} from '@/components/studio/ArticlesEditor';
import { ProjectsEditor } from '@/components/studio/ProjectsEditor';
import { ProfileEditor } from '@/components/studio/ProfileEditor';
import {
  emptyReference,
  LibraryEditor,
  type StudioReference,
} from '@/components/studio/LibraryEditor';
import type { SiteProfile } from '@/lib/profile';
import type { UnifiedProject } from '@/types/projects';

type StudioChapterTab = 'articles' | 'projects' | 'profile' | 'library';

export default function StudioWorkspace({
  storageMode: initialMode,
  onLoggedOut,
}: {
  storageMode: 'local' | 'github';
  onLoggedOut: () => void;
}) {
  const [storageMode, setStorageMode] = useState<'local' | 'github'>(initialMode);
  const [activeTab, setActiveTab] = useState<StudioChapterTab>('articles');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
    link?: string;
  } | null>(null);

  const [articles, setArticles] = useState<UnifiedArticle[]>([]);
  const [projects, setProjects] = useState<UnifiedProject[]>([]);
  const [references, setReferences] = useState<StudioReference[]>([]);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [covers, setCovers] = useState<string[]>([]);

  const [dirtyMap, setDirtyMap] = useState<Record<StudioChapterTab, boolean>>({
    articles: false,
    projects: false,
    profile: false,
    library: false,
  });

  const notify = useCallback((type: 'ok' | 'err', text: string, link?: string) => {
    setStatusMsg({ type, text, link });
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr?.text === text ? null : curr));
    }, 7000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/studio/content');
      if (res.status === 401) {
        onLoggedOut();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Impossibile caricare i contenuti');

      if (data.mode === 'github' || data.mode === 'local') setStorageMode(data.mode);

      setArticles(groupArticlesByTranslationKey(data.articles || []));
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setReferences(
        (data.references || []).map((r: any) => ({
          ...r,
          originalSlug: r.slug,
          originalLang: r.lang,
          frontmatter: {
            ...emptyReference(r.lang).frontmatter,
            ...r.frontmatter,
            tags: Array.isArray(r.frontmatter?.tags) ? r.frontmatter.tags : [],
          },
        }))
      );
      setProfile(data.profile || null);
      setCovers(Array.isArray(data.covers) ? data.covers : []);
      setDirtyMap({ articles: false, projects: false, profile: false, library: false });
    } catch (err: any) {
      notify('err', err?.message || 'Errore di caricamento');
    } finally {
      setLoading(false);
    }
  }, [notify, onLoggedOut]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await fetch('/api/studio/auth', { method: 'DELETE' }).catch(() => null);
    onLoggedOut();
  };

  const uploadAsset = async (
    file: File,
    folder: 'covers' | 'uploads' | 'docs'
  ): Promise<string | null> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/studio/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: file.name,
              dataUrl: reader.result,
              folder,
            }),
          });
          if (res.status === 401) {
            onLoggedOut();
            resolve(null);
            return;
          }
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Upload fallito');
          if (folder === 'covers') {
            setCovers((prev) => Array.from(new Set([...prev, json.url])));
          }
          notify('ok', `File caricato: ${json.url}`, json.commitUrl);
          resolve(json.url);
        } catch (err: any) {
          notify('err', err?.message || 'Errore upload file');
          resolve(null);
        }
      };
      reader.onerror = () => {
        notify('err', 'Impossibile leggere il file selezionato.');
        resolve(null);
      };
      reader.readAsDataURL(file);
    });
  };

  const saveProjects = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/studio/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projects }),
      });
      if (res.status === 401) {
        onLoggedOut();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio progetti');
      if (Array.isArray(json.projects)) setProjects(json.projects);
      setDirtyMap((p) => ({ ...p, projects: false }));
      notify(
        'ok',
        json.mode === 'github'
          ? 'Progetti salvati su GitHub! Cloudflare Pages aggiornerà il sito.'
          : 'Progetti salvati su disco locale.',
        json.commitUrl
      );
    } catch (err: any) {
      notify('err', err?.message || 'Errore salvataggio progetti');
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
        onLoggedOut();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Errore salvataggio profilo');
      setDirtyMap((p) => ({ ...p, profile: false }));
      notify(
        'ok',
        json.mode === 'github'
          ? 'Profilo salvato su GitHub! Cloudflare Pages aggiornerà il sito.'
          : 'Profilo e ricerca dottorale aggiornati su disco locale.',
        json.commitUrl
      );
    } catch (err: any) {
      notify('err', err?.message || 'Errore salvataggio profilo');
    } finally {
      setSaving(false);
    }
  };

  const chapterTabs: Array<{
    id: StudioChapterTab;
    label: string;
    count: number;
    Icon: typeof FileText;
  }> = [
    { id: 'articles', label: 'Scritti', count: articles.length, Icon: FileText },
    { id: 'projects', label: 'Progetti', count: projects.length, Icon: Layers },
    { id: 'profile', label: 'Profilo & Ricerca', count: profile?.it.publications.length ?? 0, Icon: User },
    { id: 'library', label: 'Biblioteca', count: references.length, Icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      {/* Unified Studio Top Bar (R-Table style) */}
      <div
        className="border p-5 sm:p-6 space-y-5"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5 font-mono-meta text-[11px] uppercase tracking-[0.18em]" style={{ color: 'var(--accent-gold)' }}>
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Studio · Ius Commune</span>
              </span>
              <span className="opacity-40">·</span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
                {storageMode === 'github' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
                    <span>Online (GitHub → Cloudflare Pages)</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
                    <span>Locale (Disco)</span>
                  </>
                )}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-normal">
              Regia Contenuti &amp; Pagine
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-3.5 py-2 border transition-colors"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Esci</span>
          </button>
        </div>

        {/* Unified Chapter Selector */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
          role="tablist"
          aria-label="Seleziona sezione da gestire"
        >
          {chapterTabs.map(({ id, label, count, Icon }) => {
            const active = activeTab === id;
            const hasDirty = dirtyMap[id];
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className="cursor-pointer flex items-center justify-between gap-3 border px-4 py-3 text-left transition-colors"
                style={{
                  borderColor: active ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                  color: active ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
                  <span className="font-display text-base truncate">{label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {hasDirty && (
                    <span
                      title="Modifiche non salvate"
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: 'var(--accent-gold)' }}
                    />
                  )}
                  <span
                    className="font-mono-meta text-[10px] px-2 py-0.5 border"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
                  >
                    {count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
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
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline"
              style={{ color: 'var(--accent-gold)' }}
            >
              <span>Vedi commit</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {loading ? (
        <div
          className="border p-12 text-center font-mono-meta text-xs"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--ink-muted)' }}
        >
          Caricamento archivio Ius Commune in corso...
        </div>
      ) : (
        <>
          {activeTab === 'articles' && (
            <ArticlesEditor
              articles={articles}
              covers={covers}
              saving={saving}
              onReload={loadAll}
              onNotify={notify}
              onAuthExpired={onLoggedOut}
              onUploadImage={(file, folder) => uploadAsset(file, folder)}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsEditor
              projects={projects}
              articles={articles}
              saving={saving}
              dirty={dirtyMap.projects}
              onChangeProjects={(next) => {
                setProjects(next);
                setDirtyMap((p) => ({ ...p, projects: true }));
              }}
              onSaveProjects={saveProjects}
              onUploadPdf={(file) => uploadAsset(file, 'docs')}
            />
          )}

          {activeTab === 'profile' && profile && (
            <ProfileEditor
              profile={profile}
              saving={saving}
              dirty={dirtyMap.profile}
              onChangeProfile={(next) => {
                setProfile(next);
                setDirtyMap((p) => ({ ...p, profile: true }));
              }}
              onSaveProfile={saveProfile}
            />
          )}

          {activeTab === 'library' && (
            <LibraryEditor
              articles={articles}
              references={references}
              saving={saving}
              onReload={loadAll}
              onNotify={notify}
              onAuthExpired={onLoggedOut}
            />
          )}
        </>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  FileUp,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  FieldInput,
  FieldSelect,
  FieldShell,
  FieldTextarea,
  moveArrayItem,
  SlugInput,
  slugifyClient,
  StringListEditor,
  STUDIO_INPUT_CLASS,
  STUDIO_INPUT_STYLE,
  ToggleField,
} from '@/components/studio/StudioFields';
import type { UnifiedArticle } from '@/components/studio/ArticlesEditor';
import type {
  ChapterStatus,
  LocalizedProjectContent,
  MaterialKind,
  ProjectPhase,
  RoadmapStatus,
  UnifiedProject,
} from '@/types/projects';

const PHASE_OPTIONS: Array<{ value: ProjectPhase; label: string }> = [
  { value: 'Ideazione', label: 'Ideazione' },
  { value: 'Ricerca & Fonti', label: 'Ricerca & Fonti' },
  { value: 'Stesura', label: 'Stesura' },
  { value: 'Revisione', label: 'Revisione' },
  { value: 'Pubblicato', label: 'Pubblicato' },
];

const CHAPTER_STATUS_OPTIONS: Array<{ value: ChapterStatus; label: string }> = [
  { value: 'da_iniziare', label: 'In programma' },
  { value: 'in_corso', label: 'In stesura' },
  { value: 'completato', label: 'Completato' },
];

const ROADMAP_STATUS_OPTIONS: Array<{ value: RoadmapStatus; label: string }> = [
  { value: 'completata', label: 'Completata' },
  { value: 'in_corso', label: 'In corso' },
  { value: 'prossima', label: 'Prossimamente' },
];

const MATERIAL_KIND_OPTIONS: Array<{ value: MaterialKind; label: string }> = [
  { value: 'pdf', label: 'Documento PDF' },
  { value: 'working-paper', label: 'Working Paper' },
  { value: 'slides', label: 'Slide / Presentazione' },
  { value: 'external', label: 'Link Esterno / DOI' },
];

function emptyLocalizedProject(index: number, lang: 'it' | 'en'): LocalizedProjectContent {
  return {
    slug: `nuovo-progetto-${index + 1}`,
    emblem: lang === 'it' ? `Progetto ${index + 1}` : `Project ${index + 1}`,
    category: lang === 'it' ? 'Ricerca & Dottorato' : 'PhD & Research',
    title: lang === 'it' ? `Nuovo Progetto ${index + 1}` : `New Project ${index + 1}`,
    format: lang === 'it' ? 'Ricerca & Working Papers' : 'Research & Working Papers',
    targetRelease: '2027',
    institution: 'Università della Svizzera Italiana',
    domainLabel: lang === 'it' ? 'Filosofia del Diritto' : 'Philosophy of Law',
    summary: '',
    longDescription: '',
    researchQuestions: [],
    highlights: [],
    chapters: [{ code: lang === 'it' ? 'Cap. I' : 'Ch. I', title: '', summary: '', status: 'in_corso' }],
    roadmap: [{ phase: lang === 'it' ? 'Fase 1' : 'Phase 1', title: '', period: '', status: 'in_corso' }],
    specs: [{ label: lang === 'it' ? 'Ambito' : 'Field', value: '' }],
    materials: [],
  };
}

function createEmptyProject(index: number): UnifiedProject {
  return {
    id: `progetto-${index + 1}`,
    mode: 'both',
    phase: 'Ideazione',
    progress: 15,
    featured: false,
    draft: true,
    relatedArticleKeys: [],
    it: emptyLocalizedProject(index, 'it'),
    en: emptyLocalizedProject(index, 'en'),
  };
}

export function ProjectsEditor({
  projects,
  articles,
  saving,
  dirty,
  onChangeProjects,
  onSaveProjects,
  onUploadPdf,
}: {
  projects: UnifiedProject[];
  articles: UnifiedArticle[];
  saving: boolean;
  dirty: boolean;
  onChangeProjects: (next: UnifiedProject[]) => void;
  onSaveProjects: () => Promise<void>;
  onUploadPdf: (file: File) => Promise<string | null>;
}) {
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id || '');
  const [filterMode, setFilterMode] = useState<'all' | 'published' | 'drafts'>('all');
  const [langTab, setLangTab] = useState<'it' | 'en'>('it');
  const [slugLocked, setSlugLocked] = useState(true);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const selectedIndex = projects.findIndex((p) => p.id === selectedId);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const activeProject = projects[activeIndex];

  const currentLang: 'it' | 'en' =
    activeProject?.mode === 'both' ? langTab : activeProject?.mode || 'it';
  const currentLoc = activeProject ? activeProject[currentLang] : undefined;

  const filteredList = projects
    .map((project, idx) => ({ project, idx }))
    .filter(({ project }) => {
      if (filterMode === 'drafts') return Boolean(project.draft);
      if (filterMode === 'published') return !project.draft;
      return true;
    });

  const updateActiveProject = (updater: (p: UnifiedProject) => UnifiedProject) => {
    if (!activeProject) return;
    const next = [...projects];
    const updated = updater(activeProject);
    next[activeIndex] = updated;
    onChangeProjects(next);
    if (updated.id !== selectedId) setSelectedId(updated.id);
  };

  const updateCurrentLoc = (updater: (loc: LocalizedProjectContent) => LocalizedProjectContent) => {
    updateActiveProject((p) => ({
      ...p,
      [currentLang]: updater(p[currentLang]),
    }));
  };

  const handleAddProject = () => {
    const fresh = createEmptyProject(projects.length);
    let candidate = fresh.id;
    let n = 2;
    while (projects.some((p) => p.id === candidate)) {
      candidate = `${fresh.id}-${n++}`;
    }
    fresh.id = candidate;
    onChangeProjects([...projects, fresh]);
    setSelectedId(fresh.id);
    setSlugLocked(false);
  };

  const handleDuplicate = (idx: number) => {
    const src = projects[idx];
    if (!src) return;
    const clone: UnifiedProject = JSON.parse(JSON.stringify(src));
    let candidate = `${src.id}-copia`;
    let n = 2;
    while (projects.some((p) => p.id === candidate)) {
      candidate = `${src.id}-copia-${n++}`;
    }
    clone.id = candidate;
    clone.draft = true;
    if (clone.it.title) clone.it.title = `${clone.it.title} (Copia)`;
    if (clone.it.slug) clone.it.slug = `${clone.it.slug}-copia`;
    if (clone.en.title) clone.en.title = `${clone.en.title} (Copy)`;
    if (clone.en.slug) clone.en.slug = `${clone.en.slug}-copy`;
    const next = [...projects];
    next.splice(idx + 1, 0, clone);
    onChangeProjects(next);
    setSelectedId(clone.id);
  };

  const handleDelete = (idx: number) => {
    const target = projects[idx];
    if (!target) return;
    const label = target.it.title || target.en.title || target.id;
    if (!window.confirm(`Eliminare definitivamente il progetto "${label}"?`)) return;
    const next = projects.filter((_, i) => i !== idx);
    onChangeProjects(next);
    setSelectedId(next[0]?.id || '');
  };

  const handleMaterialPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>, matIdx: number) => {
    const file = e.target.files?.[0];
    if (!file || !currentLoc) return;
    setUploadingPdf(true);
    try {
      const url = await onUploadPdf(file);
      if (url) {
        const nextMats = [...currentLoc.materials];
        nextMats[matIdx] = { ...nextMats[matIdx], url, kind: 'pdf' };
        updateCurrentLoc((l) => ({ ...l, materials: nextMats }));
      }
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const toggleRelatedArticle = (translationKey: string) => {
    updateActiveProject((p) => {
      const exists = p.relatedArticleKeys.includes(translationKey);
      return {
        ...p,
        relatedArticleKeys: exists
          ? p.relatedArticleKeys.filter((k) => k !== translationKey)
          : [...p.relatedArticleKeys, translationKey],
      };
    });
  };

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
              Capitolo II
            </p>
            <h2 className="font-display text-lg font-medium">Progetti ({projects.length})</h2>
          </div>
          <button
            type="button"
            onClick={handleAddProject}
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
              onClick={() => setFilterMode(f.id)}
              className="cursor-pointer font-mono-meta text-[10px] uppercase py-1.5 border"
              style={{
                borderColor: filterMode === f.id ? 'var(--accent-gold)' : 'var(--border-subtle)',
                backgroundColor: filterMode === f.id ? 'var(--accent-gold-soft)' : 'transparent',
                color: filterMode === f.id ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
          {filteredList.map(({ project, idx }) => {
            const active = activeProject?.id === project.id;
            const title = project.it.title || project.en.title || project.id;
            const emblem = project.it.emblem || project.en.emblem;
            return (
              <div
                key={`${project.id}-${idx}`}
                className="border p-3 flex items-start justify-between gap-2"
                style={{
                  borderColor: active ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(project.id);
                    setSlugLocked(true);
                  }}
                  className="cursor-pointer text-left flex-1 min-w-0"
                >
                  <div className="flex flex-wrap items-center gap-1.5 font-mono-meta text-[10px] uppercase">
                    <span style={{ color: 'var(--accent-gold)' }}>{emblem}</span>
                    {project.draft && (
                      <span style={{ color: 'var(--accent-crimson)' }}>· BOZZA</span>
                    )}
                    {project.featured && (
                      <span style={{ color: 'var(--accent-sage)' }}>· IN EVIDENZA</span>
                    )}
                  </div>
                  <div className="font-display text-base leading-snug mt-1 truncate">{title}</div>
                  <div className="font-mono-meta text-[10px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    {project.phase} · {project.progress}%
                  </div>
                </button>

                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onChangeProjects(moveArrayItem(projects, idx, -1))}
                    className="cursor-pointer inline-flex h-6 w-6 items-center justify-center border disabled:opacity-30"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === projects.length - 1}
                    onClick={() => onChangeProjects(moveArrayItem(projects, idx, 1))}
                    className="cursor-pointer inline-flex h-6 w-6 items-center justify-center border disabled:opacity-30"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT MAIN PANEL */}
      <div
        className="xl:col-span-8 border p-5 sm:p-7 space-y-6"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        {activeProject && currentLoc ? (
          <>
            <div
              className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono-meta text-[10px] uppercase">
                  <span style={{ color: 'var(--accent-gold)' }}>{currentLoc.emblem}</span>
                  <span>·</span>
                  <span style={{ color: 'var(--ink-secondary)' }}>{activeProject.phase}</span>
                  {activeProject.draft && (
                    <span style={{ color: 'var(--accent-crimson)' }}>· Bozza</span>
                  )}
                  {dirty && (
                    <span style={{ color: 'var(--accent-gold)' }}>● Modifiche non salvate</span>
                  )}
                </div>
                <h3 className="font-display text-2xl truncate">
                  {currentLoc.title || 'Progetto senza titolo'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!activeProject.draft && currentLoc.slug && (
                  <a
                    href={`/${currentLang}/${currentLang === 'it' ? 'progetti' : 'projects'}/${currentLoc.slug}`}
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
                  onClick={() => handleDuplicate(activeIndex)}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-2 border"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Duplica</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(activeIndex)}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase px-3 py-2 border"
                  style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveProjects}
                  className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border"
                  style={{
                    borderColor: 'var(--accent-gold)',
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold-bright)',
                  }}
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Salvataggio...' : 'Salva Progetti'}
                </button>
              </div>
            </div>

            {/* Mode & Toggles */}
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
                    updateActiveProject((p) => ({ ...p, mode: m.id }));
                    if (m.id === 'it' || m.id === 'en') setLangTab(m.id);
                  }}
                  className="cursor-pointer font-mono-meta text-[11px] uppercase px-3 py-1.5 border"
                  style={{
                    borderColor: activeProject.mode === m.id ? 'var(--accent-gold)' : 'var(--border-subtle)',
                    backgroundColor: activeProject.mode === m.id ? 'var(--accent-gold-soft)' : 'transparent',
                    color: activeProject.mode === m.id ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <ToggleField
                label="Modalità Bozza"
                description="Nasconde il progetto da /progetti e sitemap."
                checked={activeProject.draft}
                onChange={(v) => updateActiveProject((p) => ({ ...p, draft: v }))}
              />
              <ToggleField
                label="In Evidenza"
                description="Segnala questo cantiere come principale."
                checked={activeProject.featured}
                onChange={(v) => updateActiveProject((p) => ({ ...p, featured: v }))}
              />
            </div>

            {/* Phase & Progress */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <FieldSelect
                label="Fase Lavori"
                value={activeProject.phase}
                onChange={(val) =>
                  updateActiveProject((p) => ({ ...p, phase: val as ProjectPhase }))
                }
                options={PHASE_OPTIONS}
              />
              <FieldShell label={`Avanzamento Lavori: ${activeProject.progress}%`}>
                <div
                  className="flex items-center gap-3 border px-3 py-2"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeProject.progress}
                    onChange={(e) =>
                      updateActiveProject((p) => ({
                        ...p,
                        progress: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                    className="flex-1 cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={activeProject.progress}
                    onChange={(e) =>
                      updateActiveProject((p) => ({
                        ...p,
                        progress: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-16 border px-2 py-1 text-center text-xs font-mono-meta"
                    style={STUDIO_INPUT_STYLE}
                  />
                </div>
              </FieldShell>
            </div>

            {/* Related Articles Picker */}
            <FieldShell
              label="Scritti Collegati di Ius Commune"
              hint="Mostrati automaticamente nella scheda pubblica del progetto"
            >
              <div className="flex flex-wrap gap-2">
                {articles.map((art) => {
                  const selected = activeProject.relatedArticleKeys.includes(art.translationKey);
                  const label = art.it.title || art.en.title || art.translationKey;
                  return (
                    <button
                      key={art.translationKey}
                      type="button"
                      onClick={() => toggleRelatedArticle(art.translationKey)}
                      className="cursor-pointer font-mono-meta text-[11px] px-3 py-1.5 border text-left transition-colors"
                      style={{
                        borderColor: selected ? 'var(--accent-gold)' : 'var(--border-subtle)',
                        backgroundColor: selected ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                        color: selected ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                      }}
                    >
                      {selected ? '✓ ' : '+ '}
                      {label}
                    </button>
                  );
                })}
              </div>
            </FieldShell>

            {/* Language Switcher for Both */}
            {activeProject.mode === 'both' && (
              <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                {(['it', 'en'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLangTab(l)}
                    className="cursor-pointer font-mono-meta text-xs uppercase px-3 py-1.5 border"
                    style={{
                      borderColor: langTab === l ? 'var(--accent-gold)' : 'var(--border-subtle)',
                      backgroundColor: langTab === l ? 'var(--accent-gold-soft)' : 'transparent',
                      color: langTab === l ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                    }}
                  >
                    Scheda {l.toUpperCase()}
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
                  updateCurrentLoc((l) => ({
                    ...l,
                    title: val,
                    slug: slugLocked ? l.slug : slugifyClient(val),
                  }))
                }
              />
              <SlugInput
                label={`Slug URL (${currentLang.toUpperCase()})`}
                value={currentLoc.slug}
                sourceTitle={currentLoc.title}
                locked={slugLocked}
                onToggleLock={() => setSlugLocked((v) => !v)}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, slug: val }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldInput
                label="Emblema"
                hint="es. Progetto I"
                value={currentLoc.emblem}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, emblem: val }))}
              />
              <FieldInput
                label="Tipologia / Categoria"
                hint="es. Tesi di Dottorato"
                value={currentLoc.category}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, category: val }))}
              />
              <FieldInput
                label="Orizzonte"
                hint="es. 2026–2027"
                value={currentLoc.targetRelease}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, targetRelease: val }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldInput
                label="Formato"
                value={currentLoc.format}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, format: val }))}
              />
              <FieldInput
                label="Istituzione"
                value={currentLoc.institution}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, institution: val }))}
              />
              <FieldInput
                label="Ambito Disciplinare"
                value={currentLoc.domainLabel}
                onChange={(val) => updateCurrentLoc((l) => ({ ...l, domainLabel: val }))}
              />
            </div>

            <FieldTextarea
              label={`Riassunto Card (${currentLang.toUpperCase()})`}
              rows={2}
              value={currentLoc.summary}
              onChange={(val) => updateCurrentLoc((l) => ({ ...l, summary: val }))}
            />

            <FieldTextarea
              label={`Descrizione Estesa (${currentLang.toUpperCase()})`}
              rows={4}
              value={currentLoc.longDescription}
              onChange={(val) => updateCurrentLoc((l) => ({ ...l, longDescription: val }))}
            />

            <StringListEditor
              label={`Domande di Ricerca (${currentLang.toUpperCase()})`}
              items={currentLoc.researchQuestions}
              onChange={(next) => updateCurrentLoc((l) => ({ ...l, researchQuestions: next }))}
              placeholder="Formula una domanda guida della ricerca..."
              addLabel="Aggiungi Domanda"
              multiline
            />

            <StringListEditor
              label={`Punti Chiave / Highlights (${currentLang.toUpperCase()})`}
              items={currentLoc.highlights}
              onChange={(next) => updateCurrentLoc((l) => ({ ...l, highlights: next }))}
              placeholder="Es. Genealogia concettuale dal diritto romano..."
              addLabel="Aggiungi Highlight"
            />

            {/* Chapters / Architecture */}
            <FieldShell label={`Architettura & Capitoli (${currentLang.toUpperCase()})`}>
              <div className="space-y-3">
                {currentLoc.chapters.map((ch, cIdx) => (
                  <div
                    key={cIdx}
                    className="border p-3 space-y-2"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={ch.code}
                        onChange={(e) => {
                          const next = [...currentLoc.chapters];
                          next[cIdx] = { ...ch, code: e.target.value };
                          updateCurrentLoc((l) => ({ ...l, chapters: next }));
                        }}
                        placeholder="Cap. I"
                        className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
                        style={STUDIO_INPUT_STYLE}
                      />
                      <input
                        type="text"
                        value={ch.title}
                        onChange={(e) => {
                          const next = [...currentLoc.chapters];
                          next[cIdx] = { ...ch, title: e.target.value };
                          updateCurrentLoc((l) => ({ ...l, chapters: next }));
                        }}
                        placeholder="Titolo del capitolo..."
                        className={`${STUDIO_INPUT_CLASS} sm:col-span-5`}
                        style={STUDIO_INPUT_STYLE}
                      />
                      <select
                        value={ch.status}
                        onChange={(e) => {
                          const next = [...currentLoc.chapters];
                          next[cIdx] = { ...ch, status: e.target.value as ChapterStatus };
                          updateCurrentLoc((l) => ({ ...l, chapters: next }));
                        }}
                        className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                        style={STUDIO_INPUT_STYLE}
                      >
                        {CHAPTER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="sm:col-span-2 flex justify-end gap-1">
                        <button
                          type="button"
                          disabled={cIdx === 0}
                          onClick={() =>
                            updateCurrentLoc((l) => ({
                              ...l,
                              chapters: moveArrayItem(l.chapters, cIdx, -1),
                            }))
                          }
                          className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={cIdx === currentLoc.chapters.length - 1}
                          onClick={() =>
                            updateCurrentLoc((l) => ({
                              ...l,
                              chapters: moveArrayItem(l.chapters, cIdx, 1),
                            }))
                          }
                          className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentLoc((l) => ({
                              ...l,
                              chapters: l.chapters.filter((_, i) => i !== cIdx),
                            }))
                          }
                          className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={ch.summary}
                      onChange={(e) => {
                        const next = [...currentLoc.chapters];
                        next[cIdx] = { ...ch, summary: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, chapters: next }));
                      }}
                      placeholder="Breve sintesi del contenuto del capitolo..."
                      className={`${STUDIO_INPUT_CLASS} text-xs`}
                      style={STUDIO_INPUT_STYLE}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentLoc((l) => ({
                      ...l,
                      chapters: [
                        ...l.chapters,
                        {
                          code: `Cap. ${l.chapters.length + 1}`,
                          title: '',
                          summary: '',
                          status: 'da_iniziare',
                        },
                      ],
                    }))
                  }
                  className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
                  style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Aggiungi Capitolo
                </button>
              </div>
            </FieldShell>

            {/* Roadmap */}
            <FieldShell label={`Roadmap di Sviluppo (${currentLang.toUpperCase()})`}>
              <div className="space-y-2.5">
                {currentLoc.roadmap.map((step, sIdx) => (
                  <div
                    key={sIdx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border p-3"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <input
                      type="text"
                      value={step.phase}
                      onChange={(e) => {
                        const next = [...currentLoc.roadmap];
                        next[sIdx] = { ...step, phase: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, roadmap: next }));
                      }}
                      placeholder="Fase 1"
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <input
                      type="text"
                      value={step.period || ''}
                      onChange={(e) => {
                        const next = [...currentLoc.roadmap];
                        next[sIdx] = { ...step, period: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, roadmap: next }));
                      }}
                      placeholder="Periodo"
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const next = [...currentLoc.roadmap];
                        next[sIdx] = { ...step, title: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, roadmap: next }));
                      }}
                      placeholder="Titolo tappa..."
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <select
                      value={step.status}
                      onChange={(e) => {
                        const next = [...currentLoc.roadmap];
                        next[sIdx] = { ...step, status: e.target.value as RoadmapStatus };
                        updateCurrentLoc((l) => ({ ...l, roadmap: next }));
                      }}
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
                      style={STUDIO_INPUT_STYLE}
                    >
                      {ROADMAP_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <div className="sm:col-span-2 flex justify-end gap-1">
                      <button
                        type="button"
                        disabled={sIdx === 0}
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            roadmap: moveArrayItem(l.roadmap, sIdx, -1),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={sIdx === currentLoc.roadmap.length - 1}
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            roadmap: moveArrayItem(l.roadmap, sIdx, 1),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            roadmap: l.roadmap.filter((_, i) => i !== sIdx),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentLoc((l) => ({
                      ...l,
                      roadmap: [
                        ...l.roadmap,
                        { phase: `Fase ${l.roadmap.length + 1}`, period: '', title: '', status: 'prossima' },
                      ],
                    }))
                  }
                  className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
                  style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Aggiungi Tappa Roadmap
                </button>
              </div>
            </FieldShell>

            {/* Materials & PDF Uploads */}
            <FieldShell
              label={`Materiali, Working Papers & PDF (${currentLang.toUpperCase()})`}
              hint="Puoi caricare file .pdf (max 4,5 MB) o inserire link esterni https://"
            >
              <div className="space-y-3">
                {currentLoc.materials.map((mat, mIdx) => (
                  <div
                    key={mIdx}
                    className="border p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <select
                      value={mat.kind}
                      onChange={(e) => {
                        const next = [...currentLoc.materials];
                        next[mIdx] = { ...mat, kind: e.target.value as MaterialKind };
                        updateCurrentLoc((l) => ({ ...l, materials: next }));
                      }}
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                      style={STUDIO_INPUT_STYLE}
                    >
                      {MATERIAL_KIND_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={mat.title}
                      onChange={(e) => {
                        const next = [...currentLoc.materials];
                        next[mIdx] = { ...mat, title: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, materials: next }));
                      }}
                      placeholder="Titolo materiale..."
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <input
                      type="text"
                      value={mat.url}
                      onChange={(e) => {
                        const next = [...currentLoc.materials];
                        next[mIdx] = { ...mat, url: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, materials: next }));
                      }}
                      placeholder="/docs/projects/... o https://..."
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-3 font-mono-meta text-xs`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <div className="sm:col-span-2 flex justify-end gap-1">
                      <label
                        title="Carica PDF"
                        className="cursor-pointer inline-flex h-8 px-2 items-center justify-center border font-mono-meta text-[10px]"
                        style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
                      >
                        <FileUp className="w-3.5 h-3.5 mr-1" />
                        <span>{uploadingPdf ? '...' : 'PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          disabled={uploadingPdf}
                          onChange={(e) => handleMaterialPdfUpload(e, mIdx)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            materials: l.materials.filter((_, i) => i !== mIdx),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={mat.note || ''}
                      onChange={(e) => {
                        const next = [...currentLoc.materials];
                        next[mIdx] = { ...mat, note: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, materials: next }));
                      }}
                      placeholder="Nota descrittiva (opzionale)"
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-12 text-xs`}
                      style={STUDIO_INPUT_STYLE}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentLoc((l) => ({
                      ...l,
                      materials: [...l.materials, { title: '', kind: 'pdf', url: '', note: '' }],
                    }))
                  }
                  className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
                  style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Aggiungi Materiale / PDF
                </button>
              </div>
            </FieldShell>

            {/* Specs */}
            <FieldShell label={`Scheda Tecnica (${currentLang.toUpperCase()})`}>
              <div className="space-y-2">
                {currentLoc.specs.map((spec, spIdx) => (
                  <div key={spIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={spec.label}
                      onChange={(e) => {
                        const next = [...currentLoc.specs];
                        next[spIdx] = { ...spec, label: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, specs: next }));
                      }}
                      placeholder="Etichetta"
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) => {
                        const next = [...currentLoc.specs];
                        next[spIdx] = { ...spec, value: e.target.value };
                        updateCurrentLoc((l) => ({ ...l, specs: next }));
                      }}
                      placeholder="Valore"
                      className={`${STUDIO_INPUT_CLASS} sm:col-span-6`}
                      style={STUDIO_INPUT_STYLE}
                    />
                    <div className="sm:col-span-2 flex justify-end gap-1">
                      <button
                        type="button"
                        disabled={spIdx === 0}
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            specs: moveArrayItem(l.specs, spIdx, -1),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={spIdx === currentLoc.specs.length - 1}
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            specs: moveArrayItem(l.specs, spIdx, 1),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentLoc((l) => ({
                            ...l,
                            specs: l.specs.filter((_, i) => i !== spIdx),
                          }))
                        }
                        className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentLoc((l) => ({
                      ...l,
                      specs: [...l.specs, { label: '', value: '' }],
                    }))
                  }
                  className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
                  style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Aggiungi Voce Scheda
                </button>
              </div>
            </FieldShell>
          </>
        ) : (
          <p className="text-center py-12 font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
            Seleziona un progetto o creane uno nuovo.
          </p>
        )}
      </div>
    </div>
  );
}

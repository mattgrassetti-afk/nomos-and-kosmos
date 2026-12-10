import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import {
  FieldInput,
  FieldShell,
  FieldTextarea,
  moveArrayItem,
  StringListEditor,
  STUDIO_INPUT_CLASS,
  STUDIO_INPUT_STYLE,
} from '@/components/studio/StudioFields';
import type { SiteProfile } from '@/lib/profile';

export function ProfileEditor({
  profile,
  saving,
  dirty,
  onChangeProfile,
  onSaveProfile,
}: {
  profile: SiteProfile;
  saving: boolean;
  dirty: boolean;
  onChangeProfile: (next: SiteProfile) => void;
  onSaveProfile: () => Promise<void>;
}) {
  const [langTab, setLangTab] = useState<'it' | 'en'>('it');
  const loc = profile[langTab];

  const updateLoc = (patch: Partial<SiteProfile['it']>) => {
    onChangeProfile({
      ...profile,
      [langTab]: {
        ...loc,
        ...patch,
      },
    });
  };

  return (
    <div
      className="border p-5 sm:p-7 space-y-6"
      style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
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
              Testi {l.toUpperCase()}
            </button>
          ))}
          {dirty && (
            <span className="font-mono-meta text-[11px] ml-2" style={{ color: 'var(--accent-gold)' }}>
              ● Modifiche non salvate
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={onSaveProfile}
          className="cursor-pointer inline-flex items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.14em] px-4 py-2 border"
          style={{
            borderColor: 'var(--accent-gold)',
            backgroundColor: 'var(--accent-gold-soft)',
            color: 'var(--accent-gold-bright)',
          }}
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Salvataggio...' : 'Salva Profilo'}
        </button>
      </div>

      {/* Global Site & Instagram Contacts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FieldInput
          label="Titolo del Sito"
          value={profile.siteTitle}
          onChange={(val) => onChangeProfile({ ...profile, siteTitle: val })}
        />
        <FieldInput
          label="Nome Autore"
          value={profile.authorName}
          onChange={(val) => onChangeProfile({ ...profile, authorName: val })}
        />
        <FieldInput
          label="Città / Sede"
          value={profile.location}
          onChange={(val) => onChangeProfile({ ...profile, location: val })}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FieldInput
          label="Handle Instagram (mostrato al posto della mail)"
          hint="es. @iuscommune.research"
          value={profile.instagramHandle}
          onChange={(val) => onChangeProfile({ ...profile, instagramHandle: val })}
        />
        <FieldInput
          label="URL Profilo Instagram"
          hint="https://www.instagram.com/..."
          type="url"
          value={profile.instagramUrl}
          onChange={(val) => onChangeProfile({ ...profile, instagramUrl: val })}
        />
      </div>

      {/* Localized Identity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <FieldInput
          label={`Ruolo (${langTab.toUpperCase()})`}
          value={loc.role}
          onChange={(val) => updateLoc({ role: val })}
        />
        <FieldInput
          label={`Affiliazione (${langTab.toUpperCase()})`}
          value={loc.affiliation}
          onChange={(val) => updateLoc({ affiliation: val })}
        />
        <FieldInput
          label={`Tagline SEO (${langTab.toUpperCase()})`}
          value={loc.tagline}
          onChange={(val) => updateLoc({ tagline: val })}
        />
        <FieldInput
          label={`Attribuzione Citazione Hero (${langTab.toUpperCase()})`}
          value={loc.heroQuoteAttribution || ''}
          onChange={(val) => updateLoc({ heroQuoteAttribution: val })}
        />
      </div>

      <FieldTextarea
        label={`Citazione / Dichiarazione Hero (${langTab.toUpperCase()})`}
        rows={2}
        value={loc.heroStatement}
        onChange={(val) => updateLoc({ heroStatement: val })}
      />

      <StringListEditor
        label={`Biografia (${langTab.toUpperCase()} — un paragrafo per blocco)`}
        items={loc.bio}
        onChange={(nextBio) => updateLoc({ bio: nextBio })}
        placeholder="Scrivi un paragrafo biografico..."
        addLabel="Aggiungi Paragrafo Bio"
        multiline
      />

      {/* PhD Section */}
      <div className="border p-4 space-y-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="font-mono-meta text-[11px] uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
          Progetto di Dottorato ({langTab.toUpperCase()})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput
            label="Titolo Tesi di Dottorato"
            value={loc.phd.title}
            onChange={(val) => updateLoc({ phd: { ...loc.phd, title: val } })}
          />
          <FieldInput
            label="Ciclo / Periodo"
            value={loc.phd.cycle}
            onChange={(val) => updateLoc({ phd: { ...loc.phd, cycle: val } })}
          />
        </div>
        <FieldInput
          label="Istituzione Dottorato"
          value={loc.phd.institution}
          onChange={(val) => updateLoc({ phd: { ...loc.phd, institution: val } })}
        />
        <FieldTextarea
          label="Abstract Tesi"
          rows={4}
          value={loc.phd.abstract}
          onChange={(val) => updateLoc({ phd: { ...loc.phd, abstract: val } })}
        />
        <FieldInput
          label="Parole Chiave Dottorato (separate da virgola)"
          value={loc.phd.keywords.join(', ')}
          onChange={(val) =>
            updateLoc({
              phd: {
                ...loc.phd,
                keywords: val.split(',').map((s) => s.trim()).filter(Boolean),
              },
            })
          }
        />
      </div>

      {/* Research Lines */}
      <FieldShell label={`Linee di Ricerca (${langTab.toUpperCase()})`}>
        <div className="space-y-3">
          {loc.researchLines.map((line, idx) => (
            <div
              key={idx}
              className="border p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-start"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              <input
                type="text"
                value={line.title}
                onChange={(e) => {
                  const next = [...loc.researchLines];
                  next[idx] = { ...line, title: e.target.value };
                  updateLoc({ researchLines: next });
                }}
                placeholder="Titolo linea di ricerca"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                style={STUDIO_INPUT_STYLE}
              />
              <input
                type="text"
                value={line.description}
                onChange={(e) => {
                  const next = [...loc.researchLines];
                  next[idx] = { ...line, description: e.target.value };
                  updateLoc({ researchLines: next });
                }}
                placeholder="Descrizione..."
                className={`${STUDIO_INPUT_CLASS} sm:col-span-6`}
                style={STUDIO_INPUT_STYLE}
              />
              <div className="sm:col-span-2 flex justify-end gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() =>
                    updateLoc({ researchLines: moveArrayItem(loc.researchLines, idx, -1) })
                  }
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === loc.researchLines.length - 1}
                  onClick={() =>
                    updateLoc({ researchLines: moveArrayItem(loc.researchLines, idx, 1) })
                  }
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateLoc({ researchLines: loc.researchLines.filter((_, i) => i !== idx) })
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
              updateLoc({
                researchLines: [...loc.researchLines, { title: '', description: '' }],
              })
            }
            className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
            style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Aggiungi Linea di Ricerca
          </button>
        </div>
      </FieldShell>

      {/* Publications */}
      <FieldShell label={`Pubblicazioni & Working Papers (${langTab.toUpperCase()})`}>
        <div className="space-y-3">
          {loc.publications.map((pub, idx) => (
            <div
              key={idx}
              className="border p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              <input
                type="text"
                value={pub.year}
                onChange={(e) => {
                  const next = [...loc.publications];
                  next[idx] = { ...pub, year: e.target.value };
                  updateLoc({ publications: next });
                }}
                placeholder="Anno"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
                style={STUDIO_INPUT_STYLE}
              />
              <input
                type="text"
                value={pub.type}
                onChange={(e) => {
                  const next = [...loc.publications];
                  next[idx] = { ...pub, type: e.target.value };
                  updateLoc({ publications: next });
                }}
                placeholder="Tipo (es. Articolo)"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                style={STUDIO_INPUT_STYLE}
              />
              <input
                type="text"
                value={pub.title}
                onChange={(e) => {
                  const next = [...loc.publications];
                  next[idx] = { ...pub, title: e.target.value };
                  updateLoc({ publications: next });
                }}
                placeholder="Titolo pubblicazione"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-5`}
                style={STUDIO_INPUT_STYLE}
              />
              <div className="sm:col-span-2 flex justify-end gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() =>
                    updateLoc({ publications: moveArrayItem(loc.publications, idx, -1) })
                  }
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === loc.publications.length - 1}
                  onClick={() =>
                    updateLoc({ publications: moveArrayItem(loc.publications, idx, 1) })
                  }
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateLoc({ publications: loc.publications.filter((_, i) => i !== idx) })
                  }
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-crimson)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={pub.venue}
                onChange={(e) => {
                  const next = [...loc.publications];
                  next[idx] = { ...pub, venue: e.target.value };
                  updateLoc({ publications: next });
                }}
                placeholder="Rivista / Collana"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-6 text-xs`}
                style={STUDIO_INPUT_STYLE}
              />
              <input
                type="url"
                value={pub.url || ''}
                onChange={(e) => {
                  const next = [...loc.publications];
                  next[idx] = { ...pub, url: e.target.value };
                  updateLoc({ publications: next });
                }}
                placeholder="URL https://... (opzionale)"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-6 text-xs font-mono-meta`}
                style={STUDIO_INPUT_STYLE}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              updateLoc({
                publications: [
                  ...loc.publications,
                  { year: String(new Date().getFullYear()), title: '', venue: '', type: 'Articolo', url: '' },
                ],
              })
            }
            className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
            style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Aggiungi Pubblicazione
          </button>
        </div>
      </FieldShell>

      {/* Talks */}
      <FieldShell label={`Convegni & Seminari (${langTab.toUpperCase()})`}>
        <div className="space-y-3">
          {loc.talks.map((talk, idx) => (
            <div
              key={idx}
              className="border p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              <input
                type="text"
                value={talk.date}
                onChange={(e) => {
                  const next = [...loc.talks];
                  next[idx] = { ...talk, date: e.target.value };
                  updateLoc({ talks: next });
                }}
                placeholder="Data (es. Nov 2026)"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                style={STUDIO_INPUT_STYLE}
              />
              <input
                type="text"
                value={talk.title}
                onChange={(e) => {
                  const next = [...loc.talks];
                  next[idx] = { ...talk, title: e.target.value };
                  updateLoc({ talks: next });
                }}
                placeholder="Titolo intervento"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                style={STUDIO_INPUT_STYLE}
              />
              <input
                type="text"
                value={talk.event}
                onChange={(e) => {
                  const next = [...loc.talks];
                  next[idx] = { ...talk, event: e.target.value };
                  updateLoc({ talks: next });
                }}
                placeholder="Convegno / Università"
                className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                style={STUDIO_INPUT_STYLE}
              />
              <div className="sm:col-span-2 flex justify-end gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => updateLoc({ talks: moveArrayItem(loc.talks, idx, -1) })}
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === loc.talks.length - 1}
                  onClick={() => updateLoc({ talks: moveArrayItem(loc.talks, idx, 1) })}
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateLoc({ talks: loc.talks.filter((_, i) => i !== idx) })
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
              updateLoc({
                talks: [...loc.talks, { date: '', title: '', event: '' }],
              })
            }
            className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase"
            style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Aggiungi Convegno / Seminario
          </button>
        </div>
      </FieldShell>
    </div>
  );
}

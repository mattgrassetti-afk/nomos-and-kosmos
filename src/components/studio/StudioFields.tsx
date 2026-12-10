import type { ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
} from 'lucide-react';
import { ARTICLE_TOPICS, TOPIC_ACCENTS, type TopicKey } from '@/lib/taxonomy';
import { UI } from '@/i18n/translations';

export function slugifyClient(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function moveArrayItem<T>(arr: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= arr.length) return arr;
  const next = [...arr];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export const STUDIO_INPUT_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--bg-canvas)',
  borderColor: 'var(--border-subtle)',
  color: 'var(--ink-primary)',
};

export const STUDIO_INPUT_CLASS =
  'w-full px-3 py-2 border text-sm outline-none transition-colors focus:border-[var(--accent-gold)]';

export function FieldShell({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span
          className="font-mono-meta text-[10px] uppercase tracking-[0.16em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          {label}
          {required ? (
            <span className="ml-1" style={{ color: 'var(--accent-gold)' }}>
              *
            </span>
          ) : null}
        </span>
        {hint ? (
          <span className="font-mono-meta text-[10px]" style={{ color: 'var(--ink-muted)' }}>
            {hint}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

export function FieldInput({
  label,
  hint,
  required,
  value,
  onChange,
  placeholder,
  type = 'text',
  min,
  max,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  min?: number;
  max?: number;
}) {
  return (
    <FieldShell label={label} hint={hint} required={required}>
      <input
        type={type}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={STUDIO_INPUT_CLASS}
        style={STUDIO_INPUT_STYLE}
      />
    </FieldShell>
  );
}

export function FieldTextarea({
  label,
  hint,
  required,
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <FieldShell label={label} hint={hint} required={required}>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${STUDIO_INPUT_CLASS} resize-y leading-relaxed`}
        style={STUDIO_INPUT_STYLE}
      />
    </FieldShell>
  );
}

export function FieldSelect({
  label,
  hint,
  value,
  onChange,
  options,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <FieldShell label={label} hint={hint}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={STUDIO_INPUT_CLASS}
        style={STUDIO_INPUT_STYLE}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function SlugInput({
  label = 'Slug URL',
  hint,
  value,
  sourceTitle,
  locked,
  onToggleLock,
  onChange,
}: {
  label?: string;
  hint?: string;
  value: string;
  sourceTitle: string;
  locked: boolean;
  onToggleLock: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <FieldShell label={label} hint={hint}>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(slugifyClient(e.target.value))}
          placeholder="es. buona-fede-ecosistemi-digitali"
          className={`${STUDIO_INPUT_CLASS} font-mono-meta text-xs`}
          style={STUDIO_INPUT_STYLE}
        />
        <button
          type="button"
          onClick={() => onChange(slugifyClient(sourceTitle))}
          title="Rigenera slug dal titolo"
          className="cursor-pointer inline-flex h-[38px] shrink-0 items-center gap-1.5 px-3 border font-mono-meta text-[11px]"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--ink-secondary)',
          }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Dal titolo</span>
        </button>
        <button
          type="button"
          onClick={onToggleLock}
          title={locked ? 'Slug bloccato (non cambia col titolo)' : 'Slug sincronizzato col titolo'}
          className="cursor-pointer inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center border"
          style={{
            borderColor: locked ? 'var(--accent-gold)' : 'var(--border-subtle)',
            backgroundColor: locked ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
            color: locked ? 'var(--accent-gold-bright)' : 'var(--ink-muted)',
          }}
        >
          {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
        </button>
      </div>
    </FieldShell>
  );
}

export function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="cursor-pointer w-full flex items-center justify-between gap-3 border px-3.5 py-2.5 text-left transition-colors"
      style={{
        borderColor: checked ? 'var(--accent-gold)' : 'var(--border-subtle)',
        backgroundColor: checked ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
      }}
    >
      <div className="min-w-0">
        <p className="font-mono-meta text-xs uppercase tracking-[0.1em]" style={{ color: 'var(--ink-primary)' }}>
          {label}
        </p>
        {description ? (
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
            {description}
          </p>
        ) : null}
      </div>
      <span
        className="inline-flex h-5 w-10 shrink-0 items-center border px-0.5 transition-colors"
        style={{
          borderColor: checked ? 'var(--accent-gold)' : 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
          style={{
            backgroundColor: checked ? 'var(--accent-gold)' : 'var(--ink-muted)',
          }}
        />
      </span>
    </button>
  );
}

export function StringListEditor({
  label,
  hint,
  items,
  onChange,
  placeholder = 'Nuova voce...',
  addLabel = 'Aggiungi voce',
  multiline = false,
}: {
  label: string;
  hint?: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  multiline?: boolean;
}) {
  const updateItem = (idx: number, val: string) => {
    const next = [...items];
    next[idx] = val;
    onChange(next);
  };

  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <FieldShell label={label} hint={hint}>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <span
              className="inline-flex h-9 w-7 shrink-0 items-center justify-center border font-mono-meta text-[11px]"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--ink-muted)',
              }}
            >
              {idx + 1}
            </span>
            {multiline ? (
              <textarea
                rows={2}
                value={item}
                onChange={(e) => updateItem(idx, e.target.value)}
                placeholder={placeholder}
                className={`${STUDIO_INPUT_CLASS} resize-y`}
                style={STUDIO_INPUT_STYLE}
              />
            ) : (
              <input
                type="text"
                value={item}
                onChange={(e) => updateItem(idx, e.target.value)}
                placeholder={placeholder}
                className={STUDIO_INPUT_CLASS}
                style={STUDIO_INPUT_STYLE}
              />
            )}
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => onChange(moveArrayItem(items, idx, -1))}
                title="Sposta su"
                className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === items.length - 1}
                onClick={() => onChange(moveArrayItem(items, idx, 1))}
                title="Sposta giù"
                className="cursor-pointer inline-flex h-8 w-8 items-center justify-center border disabled:opacity-30"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                title="Rimuovi"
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
          onClick={() => onChange([...items, ''])}
          className="cursor-pointer inline-flex items-center gap-1.5 border border-dashed px-3 py-1.5 font-mono-meta text-[11px] uppercase tracking-[0.1em]"
          style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{addLabel}</span>
        </button>
      </div>
    </FieldShell>
  );
}

export function MultiTagPicker({
  selected,
  onChange,
}: {
  selected: TopicKey[];
  onChange: (next: TopicKey[]) => void;
}) {
  const toggle = (topic: TopicKey) => {
    if (selected.includes(topic)) {
      if (selected.length === 1) return; // Keep at least 1 selected
      onChange(selected.filter((t) => t !== topic));
    } else {
      onChange([...selected, topic]);
    }
  };

  return (
    <FieldShell
      label="Tag Principali (Selezione Multipla)"
      hint="Almeno 1 tag obbligatorio · visibili su Scritti e filtri pubblici"
      required
    >
      <div className="flex flex-wrap gap-2">
        {ARTICLE_TOPICS.map((topic) => {
          const active = selected.includes(topic);
          return (
            <button
              key={topic}
              type="button"
              onClick={() => toggle(topic)}
              aria-pressed={active}
              className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 border font-mono-meta text-[11px] uppercase tracking-[0.12em] transition-colors"
              style={{
                borderColor: active ? 'var(--accent-gold)' : 'var(--border-subtle)',
                backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                color: active ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: TOPIC_ACCENTS[topic] }}
              />
              <span>{UI.it.topics[topic]}</span>
            </button>
          );
        })}
      </div>
    </FieldShell>
  );
}

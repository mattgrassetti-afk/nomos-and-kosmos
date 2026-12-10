import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CitationBoxProps {
  titleLabel: string;
  copyLabel: string;
  copiedLabel: string;
  citations: {
    chicago: string;
    apa: string;
    bibtex: string;
  };
}

type CitationStyle = 'chicago' | 'apa' | 'bibtex';

export default function CitationBox({
  titleLabel,
  copyLabel,
  copiedLabel,
  citations,
}: CitationBoxProps) {
  const [style, setStyle] = useState<CitationStyle>('chicago');
  const [copied, setCopied] = useState(false);

  const currentText = citations[style];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback
      const ta = document.createElement('textarea');
      ta.value = currentText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section
      className="border p-5 sm:p-6"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3
          className="font-mono-meta text-[11px] uppercase tracking-[0.16em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          {titleLabel}
        </h3>
        <div className="flex items-center gap-1.5">
          {(['chicago', 'apa', 'bibtex'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStyle(tab)}
              className="cursor-pointer font-mono-meta text-[11px] uppercase tracking-[0.1em] px-2.5 py-1 border transition-colors"
              style={{
                borderColor: style === tab ? 'var(--accent-gold)' : 'var(--border-subtle)',
                color: style === tab ? 'var(--accent-gold-bright)' : 'var(--ink-secondary)',
                backgroundColor: style === tab ? 'var(--accent-gold-soft)' : 'transparent',
              }}
            >
              {tab === 'chicago' ? 'Chicago' : tab === 'apa' ? 'APA' : 'BibTeX'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        {style === 'bibtex' ? (
          <pre
            className="font-mono-meta text-xs leading-relaxed overflow-x-auto flex-1 whitespace-pre-wrap"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {currentText}
          </pre>
        ) : (
          <p
            className="font-prose text-[0.98rem] leading-relaxed flex-1"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {currentText}
          </p>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className="cursor-pointer shrink-0 inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] px-3 py-1.5 border transition-colors"
          style={{
            borderColor: 'var(--border-strong)',
            color: copied ? 'var(--accent-sage)' : 'var(--accent-gold)',
          }}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
    </section>
  );
}

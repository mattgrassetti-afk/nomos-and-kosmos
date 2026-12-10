import React, { Suspense, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';

const StudioWorkspace = React.lazy(() => import('@/components/studio/StudioWorkspace'));

export default function StudioApp({
  initialAuthenticated = false,
  initialConfigured = true,
  initialMode = 'local',
}: {
  initialAuthenticated?: boolean;
  initialConfigured?: boolean;
  initialMode?: 'local' | 'github';
}) {
  const [authChecked, setAuthChecked] = useState(initialAuthenticated);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [authConfigured, setAuthConfigured] = useState(initialConfigured);
  const [storageMode, setStorageMode] = useState<'local' | 'github'>(initialMode);

  const [codeInput, setCodeInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/studio/auth');
        const data = await res.json();
        if (!active) return;
        setAuthenticated(Boolean(data.authenticated));
        setAuthConfigured(data.configured !== false);
        if (data.mode === 'github' || data.mode === 'local') {
          setStorageMode(data.mode);
        }
      } catch {
        if (active) setAuthenticated(false);
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.SyntheticEvent<HTMLFormElement>) => {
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

  if (!authChecked) {
    return (
      <div className="py-24 text-center font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
        Verifica sessione in corso...
      </div>
    );
  }

  if (!authenticated) {
    const inputStyle: React.CSSProperties = {
      backgroundColor: 'var(--bg-canvas)',
      borderColor: 'var(--border-subtle)',
      color: 'var(--ink-primary)',
    };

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
            <div
              className="inline-flex items-center justify-center w-10 h-10 border mb-2"
              style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
            >
              <Lock className="w-4 h-4" />
            </div>
            <div className="font-mono-meta text-[10px] uppercase tracking-[0.22em]" style={{ color: 'var(--accent-gold)' }}>
              Accesso Riservato · Ius Commune
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-normal">Studio Editoriale</h1>
          </div>

          {!authConfigured && (
            <div
              className="border p-3 text-xs font-mono-meta"
              style={{ borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
            >
              Server non configurato: imposta STUDIO_ACCESS_CODE, STUDIO_PASSWORD e STUDIO_SESSION_SECRET (≥ 32 caratteri) nelle Environment Variables.
            </div>
          )}

          {loginError && (
            <div
              role="alert"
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
                autoComplete="off"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border text-sm font-mono-meta tracking-[0.15em] outline-none focus:border-[var(--accent-gold)]"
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

  return (
    <Suspense
      fallback={
        <div className="py-24 text-center font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
          Caricamento interfaccia Studio...
        </div>
      }
    >
      <StudioWorkspace
        storageMode={storageMode}
        onLoggedOut={() => setAuthenticated(false)}
      />
    </Suspense>
  );
}

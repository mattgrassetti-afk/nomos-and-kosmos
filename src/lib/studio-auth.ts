import crypto from 'node:crypto';

const SECURE_COOKIE_NAME = '__Host-ius_commune_session';
const DEV_COOKIE_NAME = 'ius_commune_session';
const SHORT_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const LONG_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

const MAX_ATTEMPTS = 6;
const WINDOW_MS = 15 * 60 * 1000;

export type StudioRuntimeEnv = Record<string, unknown> | undefined;

interface StudioKV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

// In-memory fallback stores (used in local dev or when STUDIO_KV is not bound)
const g = globalThis as typeof globalThis & {
  __iusFailedLogins?: Map<string, { count: number; resetAt: number }>;
  __iusRevokedJtis?: Map<string, number>;
  __iusDevSecret?: string;
};

const failedLogins = (g.__iusFailedLogins ??= new Map<string, { count: number; resetAt: number }>());
const revokedJtis = (g.__iusRevokedJtis ??= new Map<string, number>());

export function getEnv(name: string, runtimeEnv?: StudioRuntimeEnv): string {
  const fromRuntime = runtimeEnv?.[name];
  if (typeof fromRuntime === 'string' && fromRuntime.trim()) {
    return fromRuntime.trim();
  }
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim()) {
    return fromProcess.trim();
  }
  const fromImportMeta = (import.meta.env as Record<string, string | undefined>)?.[name];
  return (fromImportMeta ?? '').trim();
}

function getKV(runtimeEnv?: StudioRuntimeEnv): StudioKV | undefined {
  const kv = runtimeEnv?.STUDIO_KV as StudioKV | undefined;
  if (kv && typeof kv.get === 'function' && typeof kv.put === 'function' && typeof kv.delete === 'function') {
    return kv;
  }
  return undefined;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getSessionSecret(runtimeEnv?: StudioRuntimeEnv): string | null {
  const configured = getEnv('STUDIO_SESSION_SECRET', runtimeEnv);
  if (configured.length >= 32) return configured;

  // Fail-closed in production: never derive secret from credentials
  if (import.meta.env.DEV) {
    if (!g.__iusDevSecret) {
      g.__iusDevSecret = crypto.randomBytes(32).toString('hex');
      console.warn(
        '[studio-auth] STUDIO_SESSION_SECRET assente o < 32 caratteri in DEV: generato segreto effimero per questa sessione locale.'
      );
    }
    return g.__iusDevSecret;
  }

  return null;
}

export function isAuthConfigured(runtimeEnv?: StudioRuntimeEnv): boolean {
  const hasCreds = Boolean(
    getEnv('STUDIO_ACCESS_CODE', runtimeEnv) && getEnv('STUDIO_PASSWORD', runtimeEnv)
  );
  const hasSecret = Boolean(getSessionSecret(runtimeEnv));
  return hasCreds && hasSecret;
}

export function getClientKey(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return `cf:${cfIp}`;

  const nfIp = request.headers.get('x-nf-client-connection-ip')?.trim();
  if (nfIp) return `nf:${nfIp}`;

  if (import.meta.env.DEV) {
    const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    return xff ? `dev:${xff}` : 'local-dev';
  }

  return 'unknown-client';
}

export async function checkRateLimit(
  clientKey: string,
  runtimeEnv?: StudioRuntimeEnv
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  const now = Date.now();
  const kv = getKV(runtimeEnv);

  if (kv) {
    try {
      const raw = await kv.get(`rl:${clientKey}`);
      if (!raw) return { allowed: true };
      const entry = JSON.parse(raw) as { count: number; resetAt: number };
      if (!entry || now > entry.resetAt) {
        await kv.delete(`rl:${clientKey}`);
        return { allowed: true };
      }
      if (entry.count >= MAX_ATTEMPTS) {
        return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
      }
      return { allowed: true };
    } catch {
      // fallback to memory if KV transiently fails
    }
  }

  const entry = failedLogins.get(clientKey);
  if (!entry || now > entry.resetAt) {
    if (entry) failedLogins.delete(clientKey);
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export async function recordFailedAttempt(
  clientKey: string,
  runtimeEnv?: StudioRuntimeEnv
): Promise<number> {
  const now = Date.now();
  const kv = getKV(runtimeEnv);
  let nextCount = 1;

  if (kv) {
    try {
      const raw = await kv.get(`rl:${clientKey}`);
      let entry = raw ? (JSON.parse(raw) as { count: number; resetAt: number }) : null;
      if (!entry || now > entry.resetAt) {
        entry = { count: 1, resetAt: now + WINDOW_MS };
      } else {
        entry.count += 1;
      }
      nextCount = entry.count;
      const ttlSec = Math.max(60, Math.ceil((entry.resetAt - now) / 1000));
      await kv.put(`rl:${clientKey}`, JSON.stringify(entry), { expirationTtl: ttlSec });
      return nextCount;
    } catch {
      // fallback to memory
    }
  }

  const entry = failedLogins.get(clientKey);
  if (!entry || now > entry.resetAt) {
    failedLogins.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

export async function clearFailedAttempts(
  clientKey: string,
  runtimeEnv?: StudioRuntimeEnv
): Promise<void> {
  const kv = getKV(runtimeEnv);
  if (kv) {
    await kv.delete(`rl:${clientKey}`).catch(() => {});
  }
  failedLogins.delete(clientKey);
}

export function verifyCredentials(
  code: string,
  password: string,
  runtimeEnv?: StudioRuntimeEnv
): boolean {
  const expectedCode = getEnv('STUDIO_ACCESS_CODE', runtimeEnv);
  const expectedPassword = getEnv('STUDIO_PASSWORD', runtimeEnv);
  if (!expectedCode || !expectedPassword) return false;
  const codeOk = safeEqual(code.trim(), expectedCode);
  const passOk = safeEqual(password, expectedPassword);
  return codeOk && passOk;
}

function signPayload(payloadB64: string, runtimeEnv?: StudioRuntimeEnv): string | null {
  const secret = getSessionSecret(runtimeEnv);
  if (!secret) return null;
  return crypto
    .createHmac('sha256', secret)
    .update(payloadB64, 'utf8')
    .digest('base64url');
}

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim().toLowerCase() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return !import.meta.env.DEV;
  }
}

function getCookieName(request: Request): string {
  return isHttpsRequest(request) ? SECURE_COOKIE_NAME : DEV_COOKIE_NAME;
}

export function createSessionCookieHeader(
  rememberMe: boolean,
  request: Request,
  runtimeEnv?: StudioRuntimeEnv
): string {
  const ttl = rememberMe ? LONG_TTL_SECONDS : SHORT_TTL_SECONDS;
  const now = Date.now();
  const exp = now + ttl * 1000;
  const jti = crypto.randomUUID();
  const payloadB64 = Buffer.from(JSON.stringify({ v: 2, jti, iat: now, exp }), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64, runtimeEnv);
  if (!sig) {
    throw new Error('STUDIO_SESSION_SECRET non configurato.');
  }
  const cookieName = getCookieName(request);
  const secureFlag = isHttpsRequest(request) ? '; Secure' : '';
  return `${cookieName}=${payloadB64}.${sig}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ttl}${secureFlag}`;
}

export function clearSessionCookieHeader(request: Request): string {
  const cookieName = getCookieName(request);
  const secureFlag = isHttpsRequest(request) ? '; Secure' : '';
  return `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureFlag}`;
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = val;
  }
  return out;
}

function extractVerifiedPayload(
  request: Request,
  runtimeEnv?: StudioRuntimeEnv
): { jti: string; exp: number } | null {
  if (!isAuthConfigured(runtimeEnv)) return null;
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[getCookieName(request)] || cookies[SECURE_COOKIE_NAME] || cookies[DEV_COOKIE_NAME];
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64, runtimeEnv);
  if (!expectedSig || !safeEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (typeof parsed?.exp !== 'number' || parsed.exp <= Date.now()) return null;
    if (typeof parsed?.jti !== 'string' || parsed.jti.length < 8) return null;
    return { jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}

async function isJtiRevoked(jti: string, runtimeEnv?: StudioRuntimeEnv): Promise<boolean> {
  const now = Date.now();
  for (const [k, exp] of revokedJtis.entries()) {
    if (exp <= now) revokedJtis.delete(k);
  }
  if (revokedJtis.has(jti)) return true;

  const kv = getKV(runtimeEnv);
  if (kv) {
    try {
      const val = await kv.get(`revoked:${jti}`);
      return Boolean(val);
    } catch {
      return false;
    }
  }
  return false;
}

export async function revokeCurrentSession(
  request: Request,
  runtimeEnv?: StudioRuntimeEnv
): Promise<void> {
  const payload = extractVerifiedPayload(request, runtimeEnv);
  if (!payload) return;

  revokedJtis.set(payload.jti, payload.exp);
  const ttlSec = Math.max(60, Math.ceil((payload.exp - Date.now()) / 1000));
  const kv = getKV(runtimeEnv);
  if (kv) {
    await kv.put(`revoked:${payload.jti}`, '1', { expirationTtl: ttlSec }).catch(() => {});
  }
}

export async function isAuthenticated(
  request: Request,
  runtimeEnv?: StudioRuntimeEnv
): Promise<boolean> {
  const payload = extractVerifiedPayload(request, runtimeEnv);
  if (!payload) return false;
  return !(await isJtiRevoked(payload.jti, runtimeEnv));
}

export function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      ...extraHeaders,
    },
  });
}

export function unauthorizedResponse(): Response {
  return jsonResponse({ error: 'Accesso non autorizzato. Effettua il login su /studio.' }, 401);
}

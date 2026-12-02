import crypto from 'node:crypto';

const COOKIE_NAME = 'nomos_studio_session';
const SHORT_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const LONG_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

const failedLogins = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

export function getEnv(name: string): string {
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  const fromImportMeta = (import.meta.env as Record<string, string | undefined>)?.[name];
  return (fromProcess ?? fromImportMeta ?? '').trim();
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getSessionSecret(): string {
  const configured = getEnv('STUDIO_SESSION_SECRET');
  if (configured.length >= 16) return configured;
  const seed = `${getEnv('STUDIO_ACCESS_CODE')}:${getEnv('STUDIO_PASSWORD')}:nomos-session`;
  return crypto.createHash('sha256').update(seed, 'utf8').digest('hex');
}

export function isAuthConfigured(): boolean {
  return Boolean(getEnv('STUDIO_ACCESS_CODE') && getEnv('STUDIO_PASSWORD'));
}

export function getClientKey(request: Request): string {
  const ip =
    request.headers.get('x-nf-client-connection-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local';
  return ip;
}

export function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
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

export function recordFailedAttempt(clientKey: string): void {
  const now = Date.now();
  const entry = failedLogins.get(clientKey);
  if (!entry || now > entry.resetAt) {
    failedLogins.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedAttempts(clientKey: string): void {
  failedLogins.delete(clientKey);
}

export function verifyCredentials(code: string, password: string): boolean {
  const expectedCode = getEnv('STUDIO_ACCESS_CODE');
  const expectedPassword = getEnv('STUDIO_PASSWORD');
  if (!expectedCode || !expectedPassword) return false;
  const codeOk = safeEqual(code.trim(), expectedCode);
  const passOk = safeEqual(password, expectedPassword);
  return codeOk && passOk;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64, 'utf8')
    .digest('base64url');
}

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.toLowerCase() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return !import.meta.env.DEV;
  }
}

export function createSessionCookieHeader(rememberMe: boolean, request: Request): string {
  const ttl = rememberMe ? LONG_TTL_SECONDS : SHORT_TTL_SECONDS;
  const exp = Date.now() + ttl * 1000;
  const payloadB64 = Buffer.from(JSON.stringify({ v: 1, exp }), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  const secureFlag = isHttpsRequest(request) ? '; Secure' : '';
  return `${COOKIE_NAME}=${payloadB64}.${sig}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ttl}${secureFlag}`;
}

export function clearSessionCookieHeader(request: Request): string {
  const secureFlag = isHttpsRequest(request) ? '; Secure' : '';
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureFlag}`;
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

export function isAuthenticated(request: Request): boolean {
  if (!isAuthConfigured()) return false;
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return false;

  const expectedSig = signPayload(payloadB64);
  if (!safeEqual(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return typeof parsed?.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function jsonResponse(payload: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders,
    },
  });
}

export function unauthorizedResponse(): Response {
  return jsonResponse({ error: 'Accesso non autorizzato. Effettua il login su /studio.' }, 401);
}

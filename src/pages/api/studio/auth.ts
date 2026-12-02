import type { APIRoute } from 'astro';
import {
  checkRateLimit,
  clearFailedAttempts,
  clearSessionCookieHeader,
  createSessionCookieHeader,
  getClientKey,
  isAuthConfigured,
  isAuthenticated,
  jsonResponse,
  recordFailedAttempt,
  verifyCredentials,
} from '@/lib/studio-auth';
import { getStorageMode } from '@/lib/studio-storage';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  return jsonResponse({
    authenticated: isAuthenticated(request),
    configured: isAuthConfigured(),
    mode: getStorageMode(),
  });
};

export const POST: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) {
    return jsonResponse(
      {
        error:
          'Credenziali Studio non configurate sul server. Imposta STUDIO_ACCESS_CODE e STUDIO_PASSWORD nelle Environment Variables.',
      },
      503
    );
  }

  const clientKey = getClientKey(request);
  const limit = checkRateLimit(clientKey);
  if (!limit.allowed) {
    return jsonResponse(
      {
        error: `Troppi tentativi errati. Riprova tra circa ${Math.ceil((limit.retryAfterSec || 60) / 60)} minuti.`,
      },
      429
    );
  }

  try {
    const body = await request.json();
    const code = String(body?.code ?? '');
    const password = String(body?.password ?? '');
    const rememberMe = Boolean(body?.rememberMe);

    if (!verifyCredentials(code, password)) {
      recordFailedAttempt(clientKey);
      await new Promise((r) => setTimeout(r, 450));
      return jsonResponse({ error: 'Codice di accesso o password non validi.' }, 401);
    }

    clearFailedAttempts(clientKey);
    return jsonResponse(
      { ok: true, authenticated: true, mode: getStorageMode() },
      200,
      { 'Set-Cookie': createSessionCookieHeader(rememberMe, request) }
    );
  } catch {
    return jsonResponse({ error: 'Richiesta non valida.' }, 400);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': clearSessionCookieHeader(request) }
  );
};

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
  revokeCurrentSession,
  verifyCredentials,
} from '@/lib/studio-auth';
import { getStorageMode } from '@/lib/studio-storage';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = locals.runtime?.env;
  const authenticated = await isAuthenticated(request, runtimeEnv);
  if (!authenticated) {
    return jsonResponse({
      authenticated: false,
      configured: isAuthConfigured(runtimeEnv),
    });
  }
  return jsonResponse({
    authenticated: true,
    configured: true,
    mode: getStorageMode(runtimeEnv),
  });
};

export const POST: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = locals.runtime?.env;
  if (!isAuthConfigured(runtimeEnv)) {
    return jsonResponse(
      {
        error:
          'Credenziali o segreto sessione non configurati sul server. Imposta STUDIO_ACCESS_CODE, STUDIO_PASSWORD e STUDIO_SESSION_SECRET (>= 32 caratteri).',
      },
      503
    );
  }

  const clientKey = getClientKey(request);
  const limit = await checkRateLimit(clientKey, runtimeEnv);
  if (!limit.allowed) {
    console.warn('[studio-auth] Rate limit active for client:', clientKey);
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

    if (!verifyCredentials(code, password, runtimeEnv)) {
      const count = await recordFailedAttempt(clientKey, runtimeEnv);
      console.warn('[studio-auth] Failed login attempt:', { clientKey, count });
      await new Promise((r) => setTimeout(r, Math.min(1800, 400 + count * 150)));
      return jsonResponse({ error: 'Codice di accesso o password non validi.' }, 401);
    }

    await clearFailedAttempts(clientKey, runtimeEnv);
    console.info('[studio-auth] Successful login:', { clientKey, rememberMe });
    return jsonResponse(
      { ok: true, authenticated: true, mode: getStorageMode(runtimeEnv) },
      200,
      { 'Set-Cookie': createSessionCookieHeader(rememberMe, request, runtimeEnv) }
    );
  } catch {
    return jsonResponse({ error: 'Richiesta non valida.' }, 400);
  }
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = locals.runtime?.env;
  await revokeCurrentSession(request, runtimeEnv);
  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': clearSessionCookieHeader(request) }
  );
};

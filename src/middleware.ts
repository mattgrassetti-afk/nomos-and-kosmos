import { defineMiddleware } from 'astro:middleware';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isStudioRoute(pathname: string): boolean {
  return (
    pathname === '/studio' ||
    pathname.startsWith('/studio/') ||
    pathname.startsWith('/api/studio/')
  );
}

function getAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>();
  try {
    const url = new URL(request.url);
    allowed.add(url.origin);
    const xfHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const xfProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || url.protocol.replace(':', '');
    if (xfHost) {
      allowed.add(`${xfProto}://${xfHost}`);
    }
    const host = request.headers.get('host')?.trim();
    if (host) {
      allowed.add(`${url.protocol}//${host}`);
    }
  } catch {
    // ignore invalid URL
  }
  return allowed;
}

function isSameOriginRequest(request: Request): boolean {
  const allowed = getAllowedOrigins(request);
  if (allowed.size === 0) return false;

  const origin = request.headers.get('origin');
  if (origin) {
    return allowed.has(origin);
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return false;
}

function jsonError(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    },
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url } = context;

  if (!isStudioRoute(url.pathname)) {
    return next();
  }

  if (url.pathname.startsWith('/api/studio/') && MUTATING_METHODS.has(request.method.toUpperCase())) {
    if (!isSameOriginRequest(request)) {
      console.warn('[studio-security] Blocked cross-origin or missing-origin request:', {
        method: request.method,
        path: url.pathname,
      });
      return jsonError('Richiesta non consentita (Origin non valido).', 403);
    }

    if (request.method.toUpperCase() !== 'DELETE') {
      const contentType = request.headers.get('content-type') || '';
      if (!contentType.toLowerCase().includes('application/json')) {
        return jsonError('Content-Type application/json obbligatorio.', 415);
      }
    }
  }

  const response = await next();
  const headers = new Headers(response.headers);

  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (!url.pathname.startsWith('/api/')) {
    const devConnect = import.meta.env.DEV ? ' ws://127.0.0.1:* ws://localhost:*' : '';
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      `connect-src 'self'${devConnect}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ');
    headers.set('Content-Security-Policy', csp);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});

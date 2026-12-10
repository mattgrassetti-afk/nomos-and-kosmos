import type { APIRoute } from 'astro';
import { isAuthenticated, jsonResponse, unauthorizedResponse } from '@/lib/studio-auth';
import { loadAllStudioContent } from '@/lib/studio-storage';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = locals.runtime?.env;
  if (!(await isAuthenticated(request, runtimeEnv))) return unauthorizedResponse();
  try {
    const data = await loadAllStudioContent(runtimeEnv);
    return jsonResponse(data, 200);
  } catch (err: any) {
    console.error('[studio-content] Load failed:', err);
    return jsonResponse({ error: err?.message || 'Errore di caricamento archivio' }, 500);
  }
};

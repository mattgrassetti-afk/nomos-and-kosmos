import type { APIRoute } from 'astro';
import { isAuthenticated, jsonResponse, unauthorizedResponse } from '@/lib/studio-auth';
import { loadAllStudioContent } from '@/lib/studio-storage';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  if (!isAuthenticated(request)) return unauthorizedResponse();
  try {
    const data = await loadAllStudioContent();
    return jsonResponse(data, 200);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Errore di caricamento archivio' }, 500);
  }
};

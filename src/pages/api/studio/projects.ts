import type { APIRoute } from 'astro';
import { isAuthenticated, jsonResponse, unauthorizedResponse } from '@/lib/studio-auth';
import { saveProjectsData } from '@/lib/studio-storage';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = locals.runtime?.env;
  if (!(await isAuthenticated(request, runtimeEnv))) return unauthorizedResponse();
  try {
    const payload = await request.json();
    const result = await saveProjectsData(payload?.projects ?? payload, runtimeEnv);
    return jsonResponse(result, 200);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Errore salvataggio progetti' }, 400);
  }
};

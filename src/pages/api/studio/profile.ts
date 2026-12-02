import type { APIRoute } from 'astro';
import { isAuthenticated, jsonResponse, unauthorizedResponse } from '@/lib/studio-auth';
import { saveProfileData } from '@/lib/studio-storage';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!isAuthenticated(request)) return unauthorizedResponse();
  try {
    const payload = await request.json();
    const result = await saveProfileData(payload);
    return jsonResponse(result, 200);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Errore salvataggio profilo' }, 400);
  }
};

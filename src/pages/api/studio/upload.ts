import type { APIRoute } from 'astro';
import { isAuthenticated, jsonResponse, unauthorizedResponse } from '@/lib/studio-auth';
import { saveUploadedImage } from '@/lib/studio-storage';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!isAuthenticated(request)) return unauthorizedResponse();
  try {
    const payload = await request.json();
    const result = await saveUploadedImage({
      filename: String(payload?.filename || 'image.png'),
      dataUrl: String(payload?.dataUrl || ''),
      folder: payload?.folder === 'uploads' ? 'uploads' : 'covers',
    });
    return jsonResponse(result, 200);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Errore caricamento immagine' }, 400);
  }
};

import { getStore } from '@netlify/blobs';
import { jsonResponse, verifyCsrf, verifySession } from './_lib/auth.mjs';

const STORE_NAME = 'portfolio-content';
const STORE_KEY = 'current';
const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

function isValidPortfolioStructure(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  if (!data.profile || typeof data.profile !== 'object' || Array.isArray(data.profile)) return false;
  if (!Array.isArray(data.projects)) return false;
  if (!data.skills || typeof data.skills !== 'object' || Array.isArray(data.skills)) return false;
  if (!Array.isArray(data.skills.groups) || !Array.isArray(data.skills.softSkills)) return false;
  if (!Array.isArray(data.experience)) return false;
  if (!Array.isArray(data.education)) return false;
  if (!Array.isArray(data.languages)) return false;
  if (!Array.isArray(data.courses)) return false;
  if (data.recognitions !== undefined) {
    if (!data.recognitions || typeof data.recognitions !== 'object' || Array.isArray(data.recognitions)) {
      return false;
    }
    if (!Array.isArray(data.recognitions.items)) return false;
  }
  return true;
}

export default async (req) => {
  const method = req.method.toUpperCase();
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });

  if (method === 'GET') {
    try {
      const result = await store.getWithMetadata(STORE_KEY, { type: 'json' });
      const exists = Boolean(result && result.data && typeof result.data === 'object');
      return jsonResponse(
        {
          exists,
          data: exists ? result.data : null,
          updatedAt: exists ? result.metadata?.updatedAt || null : null
        },
        200,
        { 'Cache-Control': 'public, max-age=0, must-revalidate' }
      );
    } catch (err) {
      return jsonResponse(
        { error: 'No se pudo leer el contenido del portafolio.', detail: String(err?.message || '') },
        500
      );
    }
  }

  if (method === 'PUT') {
    if (!verifyCsrf(req)) {
      return jsonResponse({ error: 'Solicitud rechazada (CSRF).' }, 403);
    }
    const session = verifySession(req);
    if (!session.authenticated) {
      return jsonResponse({ error: 'Sesión no válida o expirada.' }, 401);
    }

    let rawText;
    try {
      rawText = await req.text();
    } catch {
      return jsonResponse({ error: 'No se pudo leer el cuerpo de la solicitud.' }, 400);
    }

    const byteLength = Buffer.byteLength(rawText, 'utf8');
    if (byteLength > MAX_PAYLOAD_BYTES) {
      return jsonResponse({ error: 'El contenido supera el límite permitido de 2 MB.' }, 413);
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      return jsonResponse({ error: 'Formato JSON inválido.' }, 400);
    }

    if (!isValidPortfolioStructure(data)) {
      return jsonResponse(
        { error: 'Estructura de portafolio inválida (faltan secciones requeridas).' },
        400
      );
    }

    const updatedAt = new Date().toISOString();
    try {
      await store.setJSON(STORE_KEY, data, {
        metadata: {
          updatedAt,
          updatedBy: session.username || 'admin'
        }
      });
      return jsonResponse({ saved: true, updatedAt });
    } catch (err) {
      return jsonResponse(
        { error: 'No se pudo guardar el contenido en Netlify Blobs.', detail: String(err?.message || '') },
        500
      );
    }
  }

  if (method === 'DELETE') {
    if (!verifyCsrf(req)) {
      return jsonResponse({ error: 'Solicitud rechazada (CSRF).' }, 403);
    }
    const session = verifySession(req);
    if (!session.authenticated) {
      return jsonResponse({ error: 'Sesión no válida o expirada.' }, 401);
    }

    try {
      await store.delete(STORE_KEY);
      return jsonResponse({ reset: true });
    } catch (err) {
      return jsonResponse(
        { error: 'No se pudo restaurar el contenido.', detail: String(err?.message || '') },
        500
      );
    }
  }

  return jsonResponse({ error: 'Método no permitido.' }, 405, {
    Allow: 'GET, PUT, DELETE'
  });
};

export const config = {
  path: '/api/portfolio'
};

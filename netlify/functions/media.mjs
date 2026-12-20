import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import {
  jsonResponse,
  validateImageMagicBytes,
  verifyCsrf,
  verifySession
} from './_lib/auth.mjs';

const STORE_NAME = 'portfolio-media';
const KEY_REGEX = /^[a-z0-9][a-z0-9/_-]{1,120}\.(webp|png|jpe?g|gif)$/i;
const ALLOWED_FOLDERS = new Set(['projects', 'profile', 'certificates', 'brand', 'recognitions']);
const MIME_TO_EXT = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif'
};
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

function isValidKey(key) {
  return (
    typeof key === 'string' &&
    !key.includes('..') &&
    !key.startsWith('/') &&
    !key.includes('//') &&
    KEY_REGEX.test(key)
  );
}

export default async (req) => {
  const method = req.method.toUpperCase();
  const url = new URL(req.url);
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });

  if (method === 'GET') {
    if (url.searchParams.get('list') === '1') {
      const session = verifySession(req);
      if (!session.authenticated) {
        return jsonResponse({ error: 'Sesión no válida o expirada.' }, 401);
      }
      try {
        const listed = await store.list();
        const blobs = (listed?.blobs || []).map((b) => ({
          key: b.key,
          etag: b.etag,
          url: `/api/media?key=${encodeURIComponent(b.key)}`
        }));
        return jsonResponse({ blobs });
      } catch (err) {
        return jsonResponse(
          { error: 'No se pudo listar los archivos multimedia.', detail: String(err?.message || '') },
          500
        );
      }
    }

    const key = url.searchParams.get('key') || '';
    if (!isValidKey(key)) {
      return jsonResponse({ error: 'Clave de imagen inválida.' }, 400);
    }

    try {
      const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!result || !result.data) {
        return jsonResponse({ error: 'Imagen no encontrada.' }, 404);
      }

      const headers = {
        'Content-Type': result.metadata?.contentType || 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet'
      };
      if (result.etag) {
        headers.ETag = result.etag;
      }

      return new Response(result.data, { status: 200, headers });
    } catch (err) {
      return jsonResponse(
        { error: 'No se pudo obtener la imagen.', detail: String(err?.message || '') },
        500
      );
    }
  }

  if (method === 'POST') {
    if (!verifyCsrf(req)) {
      return jsonResponse({ error: 'Solicitud rechazada (CSRF).' }, 403);
    }
    const session = verifySession(req);
    if (!session.authenticated) {
      return jsonResponse({ error: 'Sesión no válida o expirada.' }, 401);
    }

    let formData;
    try {
      formData = await req.formData();
    } catch {
      return jsonResponse({ error: 'Formato multipart/form-data inválido.' }, 400);
    }

    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return jsonResponse({ error: 'Falta el archivo de imagen en el campo "file".' }, 400);
    }

    const rawFolder = String(formData.get('folder') || 'projects').trim().toLowerCase();
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'projects';
    const mime = String(file.type || '').trim().toLowerCase();
    const ext = MIME_TO_EXT[mime];

    if (!ext) {
      return jsonResponse(
        { error: 'Tipo de imagen no permitido. Usa WebP, PNG, JPG o GIF (SVG rechazado por seguridad).' },
        415
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (bytes.byteLength < 1 || bytes.byteLength > MAX_UPLOAD_BYTES) {
      return jsonResponse(
        { error: 'El tamaño del archivo debe ser entre 1 byte y 4 MB.' },
        413
      );
    }

    if (!validateImageMagicBytes(bytes, mime)) {
      return jsonResponse(
        { error: 'El contenido binario no coincide con un formato de imagen válido.' },
        400
      );
    }

    const key = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const originalName = String(file.name || `upload.${ext}`).slice(0, 120);
    const uploadedAt = new Date().toISOString();

    try {
      await store.set(key, arrayBuffer, {
        metadata: {
          contentType: mime,
          originalName,
          size: bytes.byteLength,
          uploadedAt
        }
      });

      return jsonResponse(
        {
          key,
          url: `/api/media?key=${encodeURIComponent(key)}`,
          contentType: mime,
          size: bytes.byteLength
        },
        201
      );
    } catch (err) {
      return jsonResponse(
        { error: 'No se pudo almacenar la imagen.', detail: String(err?.message || '') },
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

    const key = url.searchParams.get('key') || '';
    if (!isValidKey(key)) {
      return jsonResponse({ error: 'Clave de imagen inválida.' }, 400);
    }

    try {
      await store.delete(key);
      return jsonResponse({ deleted: true, key });
    } catch (err) {
      return jsonResponse(
        { error: 'No se pudo eliminar la imagen.', detail: String(err?.message || '') },
        500
      );
    }
  }

  return jsonResponse({ error: 'Método no permitido.' }, 405, {
    Allow: 'GET, POST, DELETE'
  });
};

export const config = {
  path: '/api/media'
};

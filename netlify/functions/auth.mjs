import {
  clearSessionCookie,
  createSessionCookie,
  delay,
  getEnv,
  isConfigured,
  jsonResponse,
  verifyCredentials,
  verifyCsrf,
  verifySession
} from './_lib/auth.mjs';

export default async (req) => {
  const method = req.method.toUpperCase();

  if (method === 'GET') {
    const configured = isConfigured();
    const session = verifySession(req);
    return jsonResponse({
      authenticated: session.authenticated,
      configured,
      username: session.username,
      expiresAt: session.expiresAt
    });
  }

  if (method === 'POST') {
    if (!verifyCsrf(req)) {
      return jsonResponse({ error: 'Solicitud rechazada (CSRF).' }, 403);
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'Cuerpo JSON inválido.' }, 400);
    }

    const action = String(body?.action || '').toLowerCase();

    if (action === 'logout') {
      return jsonResponse(
        { authenticated: false },
        200,
        { 'Set-Cookie': clearSessionCookie(req) }
      );
    }

    if (action === 'login') {
      if (!isConfigured()) {
        return jsonResponse(
          {
            error:
              'Configura ADMIN_USER, ADMIN_PASSWORD y AUTH_SECRET en las variables de entorno de Netlify.'
          },
          503
        );
      }

      const username = String(body?.username ?? '');
      const password = String(body?.password ?? '');

      if (verifyCredentials(username, password)) {
        const expectedUser = getEnv('ADMIN_USER');
        return jsonResponse(
          { authenticated: true, username: expectedUser },
          200,
          { 'Set-Cookie': createSessionCookie(req, expectedUser) }
        );
      }

      await delay(450);
      return jsonResponse({ error: 'Usuario o contraseña incorrectos.' }, 401);
    }

    return jsonResponse({ error: 'Acción no soportada.' }, 400);
  }

  return jsonResponse({ error: 'Método no permitido.' }, 405, {
    Allow: 'GET, POST'
  });
};

export const config = {
  path: '/api/auth'
};

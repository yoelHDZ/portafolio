import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'yh_cfg_session';
export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 horas

export function getEnv(name) {
  try {
    const netlifyVal = globalThis.Netlify?.env?.get?.(name);
    if (typeof netlifyVal === 'string' && netlifyVal.length > 0) {
      return netlifyVal;
    }
  } catch {
    // Fallback a process.env fuera del runtime de Netlify
  }
  return typeof process?.env?.[name] === 'string' ? process.env[name] : '';
}

export function isConfigured() {
  const user = getEnv('ADMIN_USER');
  const pass = getEnv('ADMIN_PASSWORD');
  const passHash = getEnv('ADMIN_PASSWORD_HASH');
  const secret = getEnv('AUTH_SECRET');
  return Boolean(user && (pass || passHash) && secret);
}

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value ?? ''), 'utf8').digest('hex');
}

export function timingSafeEqualStr(a, b) {
  const digestA = crypto.createHash('sha256').update(String(a ?? ''), 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(String(b ?? ''), 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function verifyCredentials(username, password) {
  const expectedUser = getEnv('ADMIN_USER');
  const expectedPass = getEnv('ADMIN_PASSWORD');
  const expectedHashRaw = getEnv('ADMIN_PASSWORD_HASH').trim();
  const secret = getEnv('AUTH_SECRET');

  if (!expectedUser || !secret || (!expectedPass && !expectedHashRaw)) {
    return false;
  }

  const userOk = timingSafeEqualStr(String(username ?? '').trim(), expectedUser);
  let passOk = false;

  if (expectedHashRaw) {
    const normalizedExpected = expectedHashRaw.replace(/^sha256:/i, '').toLowerCase();
    const candidateHex = sha256Hex(String(password ?? '')).toLowerCase();
    passOk = timingSafeEqualStr(candidateHex, normalizedExpected);
  } else {
    passOk = timingSafeEqualStr(String(password ?? ''), expectedPass);
  }

  return userOk && passOk;
}

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const normalized = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  return Buffer.from(padded, 'base64');
}

function hmacSignature(payloadB64, secret) {
  return crypto.createHmac('sha256', secret).update(payloadB64, 'utf8').digest();
}

export function signSession(username) {
  const secret = getEnv('AUTH_SECRET');
  if (!secret) {
    throw new Error('AUTH_SECRET no configurado');
  }
  const iat = Date.now();
  const exp = iat + SESSION_TTL_SECONDS * 1000;
  const payload = { u: String(username), iat, exp };
  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const sigB64 = toBase64Url(hmacSignature(payloadB64, secret));
  return { token: `${payloadB64}.${sigB64}`, iat, exp };
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function verifySession(req) {
  if (!isConfigured()) {
    return { authenticated: false, username: null, expiresAt: null };
  }
  const secret = getEnv('AUTH_SECRET');
  const cookies = parseCookies(req?.headers?.get?.('cookie') || '');
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    return { authenticated: false, username: null, expiresAt: null };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { authenticated: false, username: null, expiresAt: null };
  }

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) {
    return { authenticated: false, username: null, expiresAt: null };
  }

  let providedSig;
  try {
    providedSig = fromBase64Url(sigB64);
  } catch {
    return { authenticated: false, username: null, expiresAt: null };
  }

  const expectedSig = hmacSignature(payloadB64, secret);
  if (providedSig.length !== expectedSig.length || !crypto.timingSafeEqual(providedSig, expectedSig)) {
    return { authenticated: false, username: null, expiresAt: null };
  }

  let payload;
  try {
    payload = JSON.parse(fromBase64Url(payloadB64).toString('utf8'));
  } catch {
    return { authenticated: false, username: null, expiresAt: null };
  }

  if (!payload || typeof payload.u !== 'string' || typeof payload.exp !== 'number') {
    return { authenticated: false, username: null, expiresAt: null };
  }

  if (Date.now() > payload.exp) {
    return { authenticated: false, username: null, expiresAt: null };
  }

  if (!timingSafeEqualStr(payload.u, getEnv('ADMIN_USER'))) {
    return { authenticated: false, username: null, expiresAt: null };
  }

  return {
    authenticated: true,
    username: payload.u,
    expiresAt: payload.exp
  };
}

function isHttpsRequest(req) {
  const forwardedProto = (req?.headers?.get?.('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (forwardedProto === 'https') return true;
  if (forwardedProto === 'http') return false;
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return true;
  }
}

export function createSessionCookie(req, username) {
  const { token } = signSession(username);
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export function clearSessionCookie(req) {
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${secureFlag}`;
}

export function verifyCsrf(req) {
  const xrw = (req?.headers?.get?.('x-requested-with') || '').toLowerCase();
  if (xrw !== 'fetch') {
    return false;
  }

  const origin = req?.headers?.get?.('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || new URL(req.url).host;
      const requestHost = rawHost.split(',')[0].trim().toLowerCase();
      if (!requestHost || originHost !== requestHost) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function validateImageMagicBytes(uint8Array, mimeType) {
  if (!(uint8Array instanceof Uint8Array) || uint8Array.length < 12) {
    return false;
  }
  const b = uint8Array;
  switch (mimeType) {
    case 'image/png':
      return (
        b[0] === 0x89 &&
        b[1] === 0x50 &&
        b[2] === 0x4e &&
        b[3] === 0x47 &&
        b[4] === 0x0d &&
        b[5] === 0x0a &&
        b[6] === 0x1a &&
        b[7] === 0x0a
      );
    case 'image/jpeg':
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/gif':
      return (
        b[0] === 0x47 &&
        b[1] === 0x49 &&
        b[2] === 0x46 &&
        b[3] === 0x38
      );
    case 'image/webp':
      return (
        b[0] === 0x52 &&
        b[1] === 0x49 &&
        b[2] === 0x46 &&
        b[3] === 0x46 &&
        b[8] === 0x57 &&
        b[9] === 0x45 &&
        b[10] === 0x42 &&
        b[11] === 0x50
      );
    default:
      return false;
  }
}

export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function loadDotEnv() {
  const candidates = [
    path.join(process.cwd(), '.env'),
    path.join(__dirname, '../../.env'),
    path.join(__dirname, '../.env'),
    path.join(__dirname, '.env')
  ];
  try {
    const { app } = require('electron');
    if (app && typeof app.getPath === 'function') {
      candidates.push(path.join(app.getPath('userData'), '.env'));
    }
  } catch (_) {}

  for (const envPath of candidates) {
    try {
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        for (const rawLine of content.split(/\r?\n/)) {
          const line = rawLine.trim();
          if (!line || line.startsWith('#')) continue;
          const eqIdx = line.indexOf('=');
          if (eqIdx <= 0) continue;
          const key = line.substring(0, eqIdx).trim();
          let val = line.substring(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (key && !process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    } catch (_) {}
  }
}
loadDotEnv();

let bundledOAuthConfig = {};
try {
  const cfgPath = path.join(__dirname, 'google-oauth-config.json');
  if (fs.existsSync(cfgPath)) {
    bundledOAuthConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) || {};
  }
} catch (_) {}

const GOOGLE_CLIENT_ID = String(
  process.env.NOCTRA_GOOGLE_CLIENT_ID
  || bundledOAuthConfig.clientId
  || '454232821400-s15b3c0m0bvs2i0dg09p08v7busr4edh.apps.googleusercontent.com'
).trim();
const GOOGLE_CLIENT_SECRET = String(
  process.env.NOCTRA_GOOGLE_CLIENT_SECRET
  || bundledOAuthConfig.clientSecret
  || ''
).trim();
const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.readonly'
];
const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.appdata'
];

function createCodeVerifier() {
  return crypto.randomBytes(32).toString('base64url');
}

function createCodeChallenge(verifier) {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

function createOAuthState() {
  return crypto.randomBytes(32).toString('base64url');
}

function createAuthorizationUrl({ redirectUri, state, codeChallenge, scopes }) {
  if (!redirectUri || !state || !codeChallenge) {
    throw new Error('Missing Google OAuth request parameters');
  }
  const requestedScopes = Array.isArray(scopes) && scopes.length ? scopes : GOOGLE_SCOPES;
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', GOOGLE_CLIENT_ID);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', requestedScopes.join(' '));
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('prompt', 'select_account consent');
  return url.toString();
}

async function requestToken(params, fetchImpl = fetch) {
  const response = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(30000)
  });
  let data;
  try {
    data = await response.json();
  } catch (_) {
    data = {};
  }
  if (!response.ok || !data.access_token) {
    const description = data.error_description || data.error || `HTTP ${response.status}`;
    throw new Error(`Google token request failed: ${description}`);
  }
  return data;
}

function exchangeAuthorizationCode({ code, redirectUri, codeVerifier }, fetchImpl = fetch) {
  const params = {
    client_id: GOOGLE_CLIENT_ID,
    code,
    code_verifier: codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri
  };
  if (GOOGLE_CLIENT_SECRET) params.client_secret = GOOGLE_CLIENT_SECRET;
  return requestToken(params, fetchImpl);
}

function refreshAccessToken(refreshToken, fetchImpl = fetch) {
  const params = {
    client_id: GOOGLE_CLIENT_ID,
    refresh_token: refreshToken,
    grant_type: 'refresh_token'
  };
  if (GOOGLE_CLIENT_SECRET) params.client_secret = GOOGLE_CLIENT_SECRET;
  return requestToken(params, fetchImpl);
}

module.exports = {
  GOOGLE_CLIENT_ID,
  GOOGLE_SCOPES,
  DRIVE_SCOPES,
  createCodeVerifier,
  createCodeChallenge,
  createOAuthState,
  createAuthorizationUrl,
  exchangeAuthorizationCode,
  refreshAccessToken
};

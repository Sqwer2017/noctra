'use strict';

const fs = require('fs');
const path = require('path');

exports.default = async function beforePack() {
  const rootDir = path.resolve(__dirname, '..');
  const envPath = path.join(rootDir, '.env');
  const envVars = {};

  if (fs.existsSync(envPath)) {
    try {
      const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
          envVars[key] = val;
        }
      }
    } catch (_) {}
  }

  const clientId = String(
    process.env.NOCTRA_GOOGLE_CLIENT_ID
    || envVars.NOCTRA_GOOGLE_CLIENT_ID
    || '454232821400-s15b3c0m0bvs2i0dg09p08v7busr4edh.apps.googleusercontent.com'
  ).trim();
  const clientSecret = String(
    process.env.NOCTRA_GOOGLE_CLIENT_SECRET
    || envVars.NOCTRA_GOOGLE_CLIENT_SECRET
    || ''
  ).trim();

  const outPath = path.join(rootDir, 'src', 'main', 'google-oauth-config.json');
  if (clientId || clientSecret) {
    let existing = {};
    try {
      if (fs.existsSync(outPath)) existing = JSON.parse(fs.readFileSync(outPath, 'utf8')) || {};
    } catch (_) {}
    const merged = {
      clientId: clientId || existing.clientId || '',
      clientSecret: clientSecret || existing.clientSecret || ''
    };
    fs.writeFileSync(outPath, JSON.stringify(merged, null, 2), 'utf8');
  }
};

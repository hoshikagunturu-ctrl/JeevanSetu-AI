import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  for (const rawLine of content.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice(7).trim();
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

// Load server/.env first, then project root .env (never overriding real process env vars)
parseEnvFile(path.join(SERVER_ROOT, '.env'));
parseEnvFile(path.join(PROJECT_ROOT, '.env'));

export function getServerConfig() {
  return {
    port: Number(process.env.PORT || 8787),
    host: process.env.HOST || '127.0.0.1',
    nodeEnv: process.env.NODE_ENV || 'development',
    allowedOrigin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
    sarvamSttModel: process.env.SARVAM_STT_MODEL || 'saaras:v4',
    sarvamSttMode: process.env.SARVAM_STT_MODE || 'codemix',
    sarvamTtsModel: process.env.SARVAM_TTS_MODEL || 'bulbul:v3',
    sarvamTtsSpeakerTe: process.env.SARVAM_TTS_SPEAKER_TE || 'priya',
    sarvamTtsSpeakerEn: process.env.SARVAM_TTS_SPEAKER_EN || 'simran',
  };
}

export function getSarvamApiKey() {
  const key = (process.env.SARVAM_API_KEY || '').trim();
  return key || null;
}

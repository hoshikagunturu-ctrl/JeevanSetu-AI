import { getSarvamApiKey, getServerConfig } from '../config/env.mjs';
import { ApiError } from '../utils/errors.mjs';

const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';
const TTS_TIMEOUT_MS = 20_000;
const MAX_TTS_TEXT_CHARS = 1200;

function resolveTargetLanguage(language) {
  if (language === 'en' || language === 'en-IN') return 'en-IN';
  return 'te-IN';
}

function mapTtsHttpError(status, payloadText) {
  const lower = (payloadText || '').toLowerCase();

  if (status === 401 || status === 403) {
    return new ApiError(
      401,
      'INVALID_API_KEY',
      'Sarvam AI authentication failed during speech synthesis. Verify SARVAM_API_KEY in server/.env.',
      { retryable: false }
    );
  }

  if (status === 429) {
    const isQuota = lower.includes('quota') || lower.includes('credit');
    return new ApiError(
      429,
      isQuota ? 'QUOTA_EXCEEDED' : 'RATE_LIMIT',
      isQuota
        ? 'Sarvam AI quota exceeded for text-to-speech.'
        : 'Sarvam AI text-to-speech rate limit reached. Please try again shortly.',
      { retryable: !isQuota }
    );
  }

  return new ApiError(
    502,
    'TTS_FAILED',
    `Sarvam Text-to-Speech failed with status ${status}.`,
    { retryable: true }
  );
}

/**
 * Converts assistant text into spoken WAV audio (base64) using Sarvam AI `bulbul:v3`.
 */
export async function synthesizeWithSarvam({ text, language, pace = 1.0 }) {
  const cleanText = (text || '').trim();
  if (!cleanText) {
    throw new ApiError(400, 'BAD_REQUEST', 'Text for speech synthesis cannot be empty.');
  }
  if (cleanText.length > MAX_TTS_TEXT_CHARS) {
    throw new ApiError(
      400,
      'BAD_REQUEST',
      `Text exceeds the ${MAX_TTS_TEXT_CHARS}-character safety limit for speech synthesis.`
    );
  }

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    throw new ApiError(
      503,
      'MISSING_API_KEY',
      'SARVAM_API_KEY is not configured on the server. Add SARVAM_API_KEY to server/.env to enable Sarvam voice output.',
      { retryable: false }
    );
  }

  const config = getServerConfig();
  const targetLanguageCode = resolveTargetLanguage(language);
  const speaker =
    targetLanguageCode === 'en-IN' ? config.sarvamTtsSpeakerEn : config.sarvamTtsSpeakerTe;
  const safePace = Math.min(1.25, Math.max(0.75, Number(pace) || 1.0));

  let lastError = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(SARVAM_TTS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': apiKey,
        },
        body: JSON.stringify({
          text: cleanText,
          target_language_code: targetLanguageCode,
          model: config.sarvamTtsModel,
          speaker,
          pace: safePace,
          speech_sample_rate: 22050,
        }),
        signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        const mapped = mapTtsHttpError(response.status, errText);
        if (attempt === 0 && (response.status === 502 || response.status === 503 || response.status === 504)) {
          lastError = mapped;
          continue;
        }
        throw mapped;
      }

      const data = await response.json();
      const base64Audio = Array.isArray(data.audios) ? data.audios[0] : null;
      if (!base64Audio) {
        throw new ApiError(502, 'TTS_FAILED', 'Sarvam TTS returned no audio data.', {
          retryable: true,
        });
      }

      return {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        languageCode: targetLanguageCode,
        model: config.sarvamTtsModel,
        speaker,
        pace: safePace,
        requestId: data.request_id || null,
      };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        lastError = new ApiError(504, 'TIMEOUT', 'Speech synthesis timed out.', { retryable: true });
      } else {
        lastError = new ApiError(
          502,
          'NETWORK_ERROR',
          'Could not reach Sarvam Text-to-Speech service.',
          { retryable: true }
        );
      }
      if (attempt === 0) continue;
    }
  }

  throw lastError;
}

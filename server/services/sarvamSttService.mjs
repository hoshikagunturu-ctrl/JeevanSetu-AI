import { getSarvamApiKey, getServerConfig } from '../config/env.mjs';
import { ApiError } from '../utils/errors.mjs';

const SARVAM_STT_URL = 'https://api.sarvam.ai/speech-to-text';
const STT_TIMEOUT_MS = 25_000;

function mapLanguageHint(hint) {
  if (hint === 'te' || hint === 'te-IN') return 'te-IN';
  if (hint === 'en' || hint === 'en-IN') return 'en-IN';
  return 'unknown';
}

function mapSarvamHttpError(status, payloadText) {
  const lower = (payloadText || '').toLowerCase();

  if (status === 401 || status === 403) {
    return new ApiError(
      401,
      'INVALID_API_KEY',
      'Sarvam AI authentication failed. Verify your SARVAM_API_KEY in server/.env.',
      {
        retryable: false,
        teluguMessage: 'Sarvam AI కీ సరైనది కాదు. దయచేసి server/.env లో SARVAM_API_KEY ను తనిఖీ చేయండి.',
      }
    );
  }

  if (status === 429) {
    const isQuota = lower.includes('quota') || lower.includes('credit') || lower.includes('insufficient');
    return new ApiError(
      429,
      isQuota ? 'QUOTA_EXCEEDED' : 'RATE_LIMIT',
      isQuota
        ? 'Sarvam AI quota or credits have been exhausted. Please check your Sarvam dashboard.'
        : 'Sarvam AI rate limit reached. Please wait briefly and try again.',
      {
        retryable: !isQuota,
        teluguMessage: 'ప్రస్తుతం వాయిస్ సేవలో పరిమితి చేరింది. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
      }
    );
  }

  if (status === 400 || status === 415 || status === 422) {
    return new ApiError(
      400,
      'STT_BAD_AUDIO',
      'Sarvam STT could not process this audio clip. Please record clear speech in WAV or WebM format.',
      {
        retryable: true,
        teluguMessage: 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.',
      }
    );
  }

  return new ApiError(
    502,
    'STT_FAILED',
    `Sarvam Speech-to-Text service returned status ${status}. Please retry.`,
    {
      retryable: true,
      teluguMessage: 'వాయిస్ గుర్తింపు సేవలో తాత్కాలిక సమస్య ఉంది. దయచేసి మరోసారి ప్రయత్నించండి.',
    }
  );
}

/**
 * Transcribes validated audio via Sarvam AI `saaras:v4` with `codemix` mode
 * so Telugu script is preserved alongside natural English terms.
 */
export async function transcribeWithSarvam({ buffer, mimeType, extension, languageHint }) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    throw new ApiError(
      503,
      'MISSING_API_KEY',
      'SARVAM_API_KEY is not configured on the server. Add SARVAM_API_KEY to server/.env to enable real Sarvam speech-to-text.',
      {
        retryable: false,
        teluguMessage: 'సర్వర్‌లో SARVAM_API_KEY కాన్ఫిగర్ చేయబడలేదు. దయచేసి server/.env లో కీని జోడించండి.',
      }
    );
  }

  const config = getServerConfig();
  const languageCode = mapLanguageHint(languageHint);
  let lastError = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const formData = new FormData();
      const audioBlob = new Blob([buffer], { type: mimeType });
      formData.append('file', audioBlob, `recording.${extension}`);
      formData.append('model', config.sarvamSttModel);
      formData.append('mode', config.sarvamSttMode);
      formData.append('language_code', languageCode);

      const response = await fetch(SARVAM_STT_URL, {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
        },
        body: formData,
        signal: AbortSignal.timeout(STT_TIMEOUT_MS),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        const mapped = mapSarvamHttpError(response.status, errText);
        if (attempt === 0 && (response.status === 502 || response.status === 503 || response.status === 504)) {
          lastError = mapped;
          continue;
        }
        throw mapped;
      }

      const data = await response.json();
      const transcript = (data.transcript || '').trim();
      const detectedLanguage = data.language_code || (languageCode === 'unknown' ? 'te-IN' : languageCode);

      return {
        transcript,
        languageCode: detectedLanguage,
        model: config.sarvamSttModel,
        mode: config.sarvamSttMode,
        requestId: data.request_id || null,
      };
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        lastError = new ApiError(
          504,
          'TIMEOUT',
          'Speech recognition timed out. Please try a shorter, clearer recording.',
          {
            retryable: true,
            teluguMessage: 'సమయం ముగిసింది. దయచేసి తక్కువ సమయంలో స్పష్టంగా మళ్లీ చెప్పండి.',
          }
        );
      } else {
        lastError = new ApiError(
          502,
          'NETWORK_ERROR',
          'Could not reach Sarvam Speech-to-Text service. Check your internet connection.',
          {
            retryable: true,
            teluguMessage: 'ఇంటర్నెట్ కనెక్షన్ సమస్య ఉంది. దయచేసి మళ్లీ ప్రయత్నించండి.',
          }
        );
      }
      if (attempt === 0) continue;
    }
  }

  throw lastError;
}

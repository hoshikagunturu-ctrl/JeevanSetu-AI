import { ApiError } from '../utils/errors.mjs';

export const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
export const MIN_AUDIO_BYTES = 1024; // Reject empty / trivial clips
export const MAX_RECORDING_SECONDS = 30; // Sarvam REST STT synchronous limit

const SUPPORTED_MIME_TYPES = new Set([
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/aac',
]);

function normalizeMime(mime) {
  return (mime || '').split(';')[0].trim().toLowerCase();
}

function hasWavHeader(buf) {
  return (
    buf.length >= 44 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WAVE'
  );
}

function hasWebmHeader(buf) {
  return (
    buf.length >= 4 &&
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  );
}

function hasOggHeader(buf) {
  return buf.length >= 4 && buf.toString('ascii', 0, 4) === 'OggS';
}

function estimateWavDurationSeconds(buf) {
  if (!hasWavHeader(buf)) return null;
  const byteRate = buf.readUInt32LE(28);
  if (!byteRate) return null;
  // Find 'data' chunk or fallback to total payload minus header
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      return chunkSize / byteRate;
    }
    offset += 8 + chunkSize;
  }
  return (buf.length - 44) / byteRate;
}

/**
 * Validates an uploaded audio buffer by size, declared MIME type, magic bytes,
 * and WAV duration constraints for Sarvam synchronous STT.
 */
export function validateAudioBuffer(buffer, rawMimeType) {
  const mimeType = normalizeMime(rawMimeType);

  if (!Buffer.isBuffer(buffer) || buffer.length < MIN_AUDIO_BYTES) {
    throw new ApiError(
      400,
      'EMPTY_AUDIO',
      'Recorded audio was empty or too short. Please speak clearly for at least a second.',
      {
        retryable: true,
        teluguMessage: 'ఆడియో రికార్డ్ కాలేదు లేదా చాలా చిన్నదిగా ఉంది. దయచేసి మరోసారి మాట్లాడండి.',
      }
    );
  }

  if (buffer.length > MAX_AUDIO_BYTES) {
    throw new ApiError(
      413,
      'PAYLOAD_TOO_LARGE',
      'Audio file exceeds the 5 MB upload limit. Please keep recordings under 28 seconds.',
      { retryable: false }
    );
  }

  if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
    throw new ApiError(
      400,
      'UNSUPPORTED_FORMAT',
      `Unsupported audio format "${mimeType || 'unknown'}". Please record WAV or WebM audio.`,
      { retryable: false }
    );
  }

  const isWav = mimeType.includes('wav');
  const isWebm = mimeType === 'audio/webm';
  const isOgg = mimeType === 'audio/ogg';

  if (isWav && !hasWavHeader(buffer)) {
    throw new ApiError(
      400,
      'UNSUPPORTED_FORMAT',
      'Invalid WAV file header. Audio must be genuine PCM WAV data.',
      { retryable: false }
    );
  }

  if (isWebm && !hasWebmHeader(buffer)) {
    throw new ApiError(
      400,
      'UNSUPPORTED_FORMAT',
      'Invalid WebM audio container header.',
      { retryable: false }
    );
  }

  if (isOgg && !hasOggHeader(buffer)) {
    throw new ApiError(
      400,
      'UNSUPPORTED_FORMAT',
      'Invalid OGG audio container header.',
      { retryable: false }
    );
  }

  const wavDuration = estimateWavDurationSeconds(buffer);
  if (wavDuration !== null) {
    if (wavDuration < 0.25) {
      throw new ApiError(
        400,
        'EMPTY_AUDIO',
        'Recording was too short to recognize speech. Please hold or speak a little longer.',
        {
          retryable: true,
          teluguMessage: 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.',
        }
      );
    }
    if (wavDuration > MAX_RECORDING_SECONDS) {
      throw new ApiError(
        400,
        'AUDIO_TOO_LONG',
        `Recording (${Math.round(wavDuration)}s) exceeds Sarvam synchronous STT limit of ${MAX_RECORDING_SECONDS}s.`,
        { retryable: false }
      );
    }
  }

  const extension = isWav ? 'wav' : isWebm ? 'webm' : isOgg ? 'ogg' : 'mp3';
  return {
    mimeType,
    extension,
    byteLength: buffer.length,
    estimatedDurationSeconds: wavDuration,
  };
}

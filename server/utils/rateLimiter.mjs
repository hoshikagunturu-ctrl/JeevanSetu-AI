import { ApiError } from './errors.mjs';

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 45;
const buckets = new Map();

export function enforceRateLimit(req) {
  const ip =
    req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'local';
  const now = Date.now();
  const entry = buckets.get(ip);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    buckets.set(ip, { windowStart: now, count: 1 });
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS_PER_WINDOW) {
    throw new ApiError(
      429,
      'RATE_LIMIT',
      'Too many requests in a short window. Please wait a few seconds and try again.',
      {
        retryable: true,
        teluguMessage: 'దయచేసి కొన్ని సెకన్లు వేచి ఉండి మళ్లీ ప్రయత్నించండి.',
      }
    );
  }
}

export async function readBodyBuffer(req, maxBytes) {
  const chunks = [];
  let total = 0;

  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        `Request payload exceeds the ${Math.round(maxBytes / (1024 * 1024))}MB safety limit.`,
        { retryable: false }
      );
    }
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

export async function readJsonBody(req, maxBytes = 256 * 1024) {
  const buf = await readBodyBuffer(req, maxBytes);
  if (!buf.length) {
    throw new ApiError(400, 'BAD_REQUEST', 'Request body cannot be empty.');
  }
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    throw new ApiError(400, 'BAD_REQUEST', 'Invalid JSON request body.');
  }
}

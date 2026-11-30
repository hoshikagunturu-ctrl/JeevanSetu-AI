import { getSarvamApiKey, getServerConfig } from './config/env.mjs';
import { ApiError, serializeError } from './utils/errors.mjs';
import { enforceRateLimit, readBodyBuffer, readJsonBody } from './utils/rateLimiter.mjs';
import { MAX_AUDIO_BYTES, validateAudioBuffer } from './services/audioValidation.mjs';
import { transcribeWithSarvam } from './services/sarvamSttService.mjs';
import { synthesizeWithSarvam } from './services/sarvamTtsService.mjs';
import {
  GREETINGS,
  createInitialSessionState,
  processConversationTurn,
} from './services/conversationEngine.mjs';
import { getKnowledgeData } from './services/ragRetriever.mjs';
import { createEmptyContext } from './services/contextExtractor.mjs';
import { assessEligibility } from './services/eligibilityEngine.mjs';
import { getReasoningProviderStatus } from './services/reasoningProvider.mjs';
import {
  buildAppealGuidance,
  getOfficialContacts,
  getVerifiedHospitals,
  navigateHospitals,
  selectRelevantContacts,
} from './services/assistanceWorkflows.mjs';
import { generateActionPlan } from './services/actionPlanGenerator.mjs';
import { analyzeHospitalBill } from './services/billAnalyzer.mjs';

const config = getServerConfig();

function sendJson(res, status, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.writeHead(status);
  res.end(JSON.stringify(payload));
}

function resolveAllowedCorsOrigin(req) {
  const reqOrigin = req.headers?.origin ? String(req.headers.origin) : '';
  if (!reqOrigin) return config.allowedOrigin;
  if (reqOrigin === config.allowedOrigin) return reqOrigin;
  if (process.env.VERCEL && /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(reqOrigin)) {
    return reqOrigin;
  }
  return config.allowedOrigin;
}

function resolveRequestPathname(req) {
  const rawUrl = new URL(req.url || '/', `http://127.0.0.1:${config.port || 8787}`);
  const rewritePath = rawUrl.searchParams.get('__path');
  if (rewritePath !== null && rewritePath !== '') {
    return `/api/${rewritePath.replace(/^\/+/, '')}`;
  }
  return rawUrl.pathname;
}

async function extractAudioPayload(req) {
  const contentType = (req.headers['content-type'] || '').toLowerCase();

  if (contentType.includes('application/json')) {
    const body = await readJsonBody(req, Math.ceil(MAX_AUDIO_BYTES * 1.45));
    const base64 = (body.audioBase64 || '').replace(/^data:[^;]+;base64,/, '');
    if (!base64) {
      throw new ApiError(400, 'EMPTY_AUDIO', 'Audio payload was empty.');
    }
    const buffer = Buffer.from(base64, 'base64');
    return {
      buffer,
      mimeType: body.mimeType || 'audio/wav',
      languageHint: body.languageHint || 'unknown',
    };
  }

  if (contentType.includes('multipart/form-data')) {
    const boundaryMatch = contentType.match(/boundary=([^;]+)/i);
    if (!boundaryMatch) {
      throw new ApiError(400, 'BAD_REQUEST', 'Missing multipart boundary.');
    }
    const raw = await readBodyBuffer(req, MAX_AUDIO_BYTES + 128 * 1024);
    const boundary = `--${boundaryMatch[1].replace(/^"|"$/g, '')}`;
    const rawStr = raw.toString('latin1');
    const parts = rawStr.split(boundary).slice(1, -1);

    let fileBuffer = null;
    let fileMime = 'audio/wav';
    let languageHint = 'unknown';

    for (const part of parts) {
      const headerEnd = part.indexOf('\r\n\r\n');
      if (headerEnd === -1) continue;
      const headers = part.slice(0, headerEnd);
      const bodySlice = part.slice(headerEnd + 4, part.endsWith('\r\n') ? -2 : undefined);

      if (/name="file"/i.test(headers)) {
        const typeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
        if (typeMatch) fileMime = typeMatch[1].trim();
        fileBuffer = Buffer.from(bodySlice, 'latin1');
      } else if (/name="languageHint"|name="language_code"/i.test(headers)) {
        languageHint = bodySlice.trim();
      }
    }

    if (!fileBuffer) {
      throw new ApiError(400, 'EMPTY_AUDIO', 'No audio file field found in multipart upload.');
    }

    return { buffer: fileBuffer, mimeType: fileMime, languageHint };
  }

  throw new ApiError(
    415,
    'UNSUPPORTED_FORMAT',
    'Send audio as JSON base64 or multipart/form-data.'
  );
}

/**
 * Shared HTTP request handler used by both localhost (`server/index.mjs`)
 * and Vercel Serverless (`api/index.mjs`).
 */
export async function handleApiRequest(req, res) {
  res.setHeader('Access-Control-Allow-Origin', resolveAllowedCorsOrigin(req));
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const pathname = resolveRequestPathname(req);

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const hasSarvamKey = Boolean(getSarvamApiKey());
      const knowledge = getKnowledgeData();
      const reasoningStatus = getReasoningProviderStatus();

      sendJson(res, 200, {
        service: 'jeevansetu-ai-backend',
        phase: 4,
        runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-http',
        mode: hasSarvamKey ? 'sarvam-live-voice-and-navigator' : 'key-required',
        status: 'ok',
        integrations: {
          sarvamVoice: hasSarvamKey,
          geminiReasoning: reasoningStatus.geminiActive,
          geminiConfigured: reasoningStatus.geminiConfigured,
        },
        reasoningProvider: reasoningStatus.activeProvider,
        knowledgeBase: {
          schemaVersion: knowledge.schemaVersion,
          lastReviewed: knowledge.lastReviewed,
          schemeCount: knowledge.schemes.length,
          conceptCount: knowledge.concepts.length,
        },
        models: {
          stt: config.sarvamSttModel,
          sttMode: config.sarvamSttMode,
          tts: config.sarvamTtsModel,
        },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/schemes') {
      const knowledge = getKnowledgeData();
      sendJson(res, 200, {
        ok: true,
        schemaVersion: knowledge.schemaVersion,
        lastReviewed: knowledge.lastReviewed,
        schemes: knowledge.schemes,
        concepts: knowledge.concepts,
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/schemes/assess') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 64 * 1024);
      const ctx = {
        ...createEmptyContext('en'),
        ...(body.context || {}),
        existingCoverage: Array.isArray(body.context?.existingCoverage)
          ? body.context.existingCoverage
          : [],
      };
      const result = assessEligibility(ctx);
      sendJson(res, 200, {
        ok: true,
        ...result,
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/directory/contacts') {
      const directory = getOfficialContacts();
      sendJson(res, 200, { ok: true, ...directory });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/directory/hospitals') {
      const directory = getVerifiedHospitals();
      sendJson(res, 200, { ok: true, ...directory });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/assistance/action-plan') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 128 * 1024);
      const ctx = {
        ...createEmptyContext('en'),
        ...(body.context || {}),
        existingCoverage: Array.isArray(body.context?.existingCoverage)
          ? body.context.existingCoverage
          : [],
      };
      const eligibility = assessEligibility(ctx);
      const plan = generateActionPlan({ ctx, eligibility, billSummary: body.billSummary || null });
      sendJson(res, 200, { ok: true, actionPlan: plan });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/assistance/appeal-draft') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 32 * 1024);
      const appeal = buildAppealGuidance(body || {});
      sendJson(res, 200, { ok: true, ...appeal });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/bill-shield/analyze') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 512 * 1024);
      const analysis = analyzeHospitalBill(body || {});
      sendJson(res, 200, { ok: true, ...analysis });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/voice/transcribe') {
      enforceRateLimit(req);
      const { buffer, mimeType, languageHint } = await extractAudioPayload(req);
      const validated = validateAudioBuffer(buffer, mimeType);
      const sttResult = await transcribeWithSarvam({
        buffer,
        mimeType: validated.mimeType,
        extension: validated.extension,
        languageHint,
      });

      sendJson(res, 200, {
        ok: true,
        ...sttResult,
        audioDurationSeconds: validated.estimatedDurationSeconds,
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/voice/synthesize') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 64 * 1024);
      const ttsResult = await synthesizeWithSarvam({
        text: body.text,
        language: body.language,
        pace: body.pace,
      });

      sendJson(res, 200, {
        ok: true,
        ...ttsResult,
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/voice/conversation') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 64 * 1024);

      if (body.action === 'greet') {
        const lang = body.language === 'en' ? 'en' : 'te';
        sendJson(res, 200, {
          ok: true,
          replyText: GREETINGS[lang],
          spokenText: GREETINGS[lang],
          language: lang,
          state: createInitialSessionState(lang),
          unclear: false,
          suggestTextFallback: false,
          assessmentCards: [],
          bimaCards: [],
          quickOptions: [],
          smartSuggestions: [],
          providerStatus: getReasoningProviderStatus(),
        });
        return;
      }

      const result = processConversationTurn({
        userText: body.userText,
        language: body.language,
        languageExplicit: Boolean(body.languageExplicit),
        state: body.state,
        resetField: body.resetField || body.correctionField || null,
        billSummary: body.billSummary || null,
      });

      sendJson(res, 200, {
        ok: true,
        ...result,
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/directory/match') {
      enforceRateLimit(req);
      const body = await readJsonBody(req, 64 * 1024);
      const ctx = {
        ...createEmptyContext('en'),
        ...(body.context || {}),
        existingCoverage: Array.isArray(body.context?.existingCoverage)
          ? body.context.existingCoverage
          : [],
      };
      const eligibility = assessEligibility(ctx);
      sendJson(res, 200, {
        ok: true,
        contacts: selectRelevantContacts(ctx, eligibility.topRelevant),
        hospitals: navigateHospitals(ctx),
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
  } catch (err) {
    const { status, body } = serializeError(err);
    sendJson(res, status, body);
  }
}

import type {
  AssistantLanguage,
  ConversationResponse,
  ConversationSessionState,
  EligibilityAssessmentResponse,
  ExtractedContext,
  SttLanguageHint,
  SynthesizeResponse,
  TranscribeResponse,
  VoiceErrorState,
} from '../types';
import { blobToBase64 } from './wavEncoder';

export class VoiceApiError extends Error {
  code: string;
  teluguMessage?: string;
  retryable: boolean;

  constructor(err: VoiceErrorState) {
    super(err.message);
    this.name = 'VoiceApiError';
    this.code = err.code;
    this.teluguMessage = err.teluguMessage;
    this.retryable = err.retryable;
  }
}

export interface BackendHealthStatus {
  service: string;
  phase: number;
  mode: string;
  status: string;
  integrations: {
    sarvamVoice: boolean;
    geminiReasoning: boolean;
    geminiConfigured?: boolean;
  };
  reasoningProvider?: string;
  knowledgeBase?: {
    schemaVersion: string;
    lastReviewed: string;
    schemeCount: number;
    conceptCount: number;
  };
  models?: {
    stt: string;
    sttMode: string;
    tts: string;
  };
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const apiErr = data?.error;
    throw new VoiceApiError({
      code: apiErr?.code || `HTTP_${response.status}`,
      message:
        apiErr?.message ||
        `Voice server returned status ${response.status}. Please try again.`,
      teluguMessage: apiErr?.teluguMessage,
      retryable: apiErr?.retryable ?? response.status >= 500,
    });
  }
  return data as T;
}

function handleFetchError(err: unknown): never {
  if (err instanceof VoiceApiError) throw err;
  if (err instanceof DOMException && err.name === 'AbortError') {
    throw new VoiceApiError({
      code: 'CANCELLED',
      message: 'Voice request was cancelled.',
      retryable: true,
    });
  }
  throw new VoiceApiError({
    code: 'NETWORK_ERROR',
    message:
      'Could not reach the JeevanSetu backend server. Ensure `npm run server` is running on port 8787.',
    teluguMessage:
      'సర్వర్‌కు కనెక్ట్ కాలేకపోయాము. దయచేసి బ్యాకెండ్ సర్వర్ రన్ అవుతుందో లేదో తనిఖీ చేయండి.',
    retryable: true,
  });
}

export async function fetchVoiceHealth(signal?: AbortSignal): Promise<BackendHealthStatus> {
  try {
    const res = await fetch('/api/health', { signal });
    return await parseJsonOrThrow<BackendHealthStatus>(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function transcribeAudio(
  wavBlob: Blob,
  languageHint: SttLanguageHint,
  signal?: AbortSignal
): Promise<TranscribeResponse> {
  try {
    const audioBase64 = await blobToBase64(wavBlob);
    const res = await fetch('/api/voice/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: wavBlob.type || 'audio/wav',
        languageHint,
      }),
      signal,
    });
    return await parseJsonOrThrow<TranscribeResponse>(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function synthesizeSpeech(
  text: string,
  language: AssistantLanguage,
  pace = 1.0,
  signal?: AbortSignal
): Promise<SynthesizeResponse> {
  try {
    const res = await fetch('/api/voice/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language, pace }),
      signal,
    });
    return await parseJsonOrThrow<SynthesizeResponse>(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function sendConversationTurn(
  params: {
    action?: 'greet' | 'turn';
    userText?: string;
    language: AssistantLanguage;
    languageExplicit?: boolean;
    state?: ConversationSessionState;
    resetField?: string | null;
    billSummary?: unknown;
  },
  signal?: AbortSignal
): Promise<ConversationResponse> {
  try {
    const res = await fetch('/api/voice/conversation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });
    return await parseJsonOrThrow<ConversationResponse>(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function assessFinancialAid(
  context: Partial<ExtractedContext>,
  signal?: AbortSignal
): Promise<EligibilityAssessmentResponse> {
  try {
    const res = await fetch('/api/schemes/assess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context }),
      signal,
    });
    return await parseJsonOrThrow<EligibilityAssessmentResponse>(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function generateActionPlanApi(
  params: {
    context: Partial<ExtractedContext>;
    billSummary?: unknown;
  },
  signal?: AbortSignal
): Promise<{ ok: boolean; actionPlan: import('../types').PersonalizedActionPlan }> {
  try {
    const res = await fetch('/api/assistance/action-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });
    return await parseJsonOrThrow(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function generateAppealDraftApi(
  params: {
    insurerName?: string;
    policyReference?: string;
    patientRelation?: string;
    rejectionReason?: string;
  },
  signal?: AbortSignal
): Promise<{ ok: boolean } & import('../types').AppealGuidance> {
  try {
    const res = await fetch('/api/assistance/appeal-draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });
    return await parseJsonOrThrow(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

export async function analyzeHospitalBillApi(
  params: {
    items?: Array<{
      id?: string;
      description: string;
      category?: string;
      quantity?: number;
      unitPrice?: number;
      unitAmount?: number;
      billedAmount?: number;
      totalAmount?: number;
      date?: string;
    }>;
    rawText?: string;
    declaredTotal?: number | null;
    statedSubtotal?: number | null;
    estimatedAmount?: number | null;
    discounts?: number;
    statedDiscountApplied?: number | null;
    insuranceDeduction?: number;
    expectedInsuranceApproved?: number | null;
    hospitalName?: string;
  },
  signal?: AbortSignal
): Promise<import('../types').BillAnalysisResponse> {
  try {
    const res = await fetch('/api/bill-shield/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });
    return await parseJsonOrThrow(res);
  } catch (err) {
    return handleFetchError(err);
  }
}

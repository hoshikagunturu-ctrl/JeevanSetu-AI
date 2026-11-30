import type { AssistantLanguage, ConversationSessionState, ExtractedContext } from '../types';

export const PHASE2_GREETINGS: Record<AssistantLanguage, { text: string; translation?: string }> = {
  te: {
    text: 'నమస్కారం! నేను జీవన్ సేతు AI. ఆసుపత్రి ఖర్చులు, ప్రభుత్వ ఆరోగ్య పథకాలు లేదా ఆరోగ్య బీమా గురించి మీ పరిస్థితిని చెప్పండి — నేను సరైన మార్గాన్ని సూచించగలను.',
    translation:
      'Namaskaram! I am JeevanSetu AI. Share your hospital situation, government health scheme question, or insurance doubt in your own words.',
  },
  en: {
    text: 'Hello! I am JeevanSetu AI. Tell me about your hospital situation, government health schemes, or insurance question in your own words.',
  },
};

export const UNCLEAR_SPEECH_FALLBACK: Record<AssistantLanguage, string> = {
  te: 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.',
  en: 'Sorry, I could not hear that clearly. Please try speaking again.',
};

export function createEmptyClientContext(language: AssistantLanguage): ExtractedContext {
  return {
    language,
    patientRelationship: null,
    patientAge: null,
    patientGender: null,
    patientMaritalStatus: null,
    patientEarning: null,
    parentMonthlyIncomeUnder9k: null,
    state: null,
    district: null,
    employmentType: null,
    employmentHolder: null,
    employmentMode: null,
    employeeMonthlyWageUnder21k: null,
    incomeTier: null,
    rationCard: null,
    existingCoverage: [],
    hospitalType: null,
    disabilityDisclosed: null,
    bimaContext: null,
  };
}

export function createClientInitialSession(language: AssistantLanguage): ConversationSessionState {
  return {
    sessionId: `js-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    language,
    goal: 'scheme_navigation',
    context: createEmptyClientContext(language),
    pendingQuestion: null,
    unresolvedRequirements: ['patientAge', 'employmentType', 'state', 'existingCoverage'],
    history: [],
    unclearAttempts: 0,
    turnCount: 0,
    completed: false,
  };
}

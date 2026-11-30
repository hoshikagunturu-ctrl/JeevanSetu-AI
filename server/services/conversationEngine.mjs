import { createEmptyContext } from './contextExtractor.mjs';
import { generateIntelligentTurn, getReasoningProviderStatus } from './reasoningProvider.mjs';

export const GREETINGS = {
  te: 'నమస్కారం! నేను జీవన్ సేతు AI — మీ ఆరోగ్య ఆర్థిక సహాయక నేవిగేటర్. ఆసుపత్రి ఖర్చులు, ప్రభుత్వ పథకాలు, ఉద్యోగ/కుటుంబ బీమా లేదా ఆసుపత్రి బిల్లు గురించి మీ పరిస్థితిని చెప్పండి.',
  en: 'Hello! I am JeevanSetu AI, your healthcare financial navigator. Share your age, hospital situation, scheme, or insurance question in your own words.',
};

export function createInitialSessionState(language = 'te', sessionId = null) {
  const lang = language === 'en' ? 'en' : 'te';
  return {
    sessionId: sessionId || `js-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    language: lang,
    goal: 'scheme_navigation',
    context: createEmptyContext(lang),
    pendingQuestion: null,
    unresolvedRequirements: ['patientAge', 'employmentType', 'state', 'existingCoverage'],
    history: [],
    unclearAttempts: 0,
    turnCount: 0,
    completed: false,
  };
}

export function processConversationTurn({
  userText,
  language,
  languageExplicit = false,
  state,
  resetField = null,
  billSummary = null,
}) {
  const inferredLang = language === 'en' || language === 'te' ? language : (state?.language === 'en' ? 'en' : 'te');
  const prevState = state
    ? {
        ...createInitialSessionState(inferredLang, state.sessionId),
        ...state,
        language: state.language || inferredLang,
        context: {
          ...createEmptyContext(state.language || inferredLang),
          ...(state.context || {}),
          ...(billSummary ? { activeBillSummary: billSummary } : {}),
        },
        history: Array.isArray(state.history) ? state.history : [],
        unresolvedRequirements: Array.isArray(state.unresolvedRequirements)
          ? state.unresolvedRequirements
          : [],
      }
    : createInitialSessionState(inferredLang);

  const lang = languageExplicit ? inferredLang : prevState.language;

  if (resetField && !userText) {
    const updatedCtx = { ...prevState.context };
    if (resetField === 'patientAge') {
      updatedCtx.patientAge = null;
      updatedCtx.patientAgeDetails = null;
    }
    if (resetField === 'district' || resetField === 'state') {
      updatedCtx.district = null;
      updatedCtx.state = null;
    }
    if (resetField === 'employmentType') {
      updatedCtx.employmentType = null;
      updatedCtx.employmentMode = null;
      updatedCtx.profession = null;
      updatedCtx.professionLabel = null;
      updatedCtx.parentEmploymentAnswered = false;
    }
    if (resetField === 'existingCoverage') {
      updatedCtx.existingCoverage = [];
      updatedCtx.disclosedNoCoverage = false;
      updatedCtx.hasUnspecifiedCoverage = false;
    }
    if (resetField === 'patientRelationship') updatedCtx.patientRelationship = null;

    const askMap = {
      patientAge:
        lang === 'te' ? 'సరే, రోగి సరైన వయస్సు (రోజులు, నెలలు లేదా సంవత్సరాలలో) ఎంత?' : 'Sure, what is the patient’s updated age (in days, months, or years)?',
      district:
        lang === 'te' ? 'సరే, మీరు ఏ రాష్ట్రం మరియు జిల్లాలో నివసిస్తున్నారు?' : 'Sure, which state and district do you reside in?',
      employmentType:
        lang === 'te'
          ? 'సరే, వృత్తి, ఉద్యోగం లేదా పెన్షన్ వివరాలను చెప్పండి.'
          : 'Sure, please share the updated profession, employment, or pension details.',
      existingCoverage:
        lang === 'te' ? 'సరే, ప్రస్తుతం ఉన్న ఆరోగ్య బీమా వివరాలను చెప్పండి.' : 'Sure, please share the updated health coverage details.',
      patientRelationship:
        lang === 'te' ? 'సరే, రోగి ఎవరు (మీరేనా లేక కుటుంబ సభ్యులా)?' : 'Sure, who is the patient (yourself or a family member)?',
    };

    const replyText = askMap[resetField] || GREETINGS[lang];
    const pendingQuestion = {
      questionId: `reset_${resetField}`,
      field: resetField,
      promptText: replyText,
      expectedType: resetField === 'patientAge' ? 'age' : resetField === 'district' ? 'location' : resetField,
      acceptedOptions: [],
      askedAtTurn: prevState.turnCount || 0,
    };
    updatedCtx._lastAskedField = resetField;
    return {
      replyText,
      spokenText: replyText,
      language: lang,
      state: {
        ...prevState,
        context: updatedCtx,
        pendingQuestion,
      },
      unclear: false,
      suggestTextFallback: false,
      assessmentCards: [],
      bimaCards: [],
      quickOptions: [],
      smartSuggestions: [],
      nextQuestion: pendingQuestion,
      providerStatus: getReasoningProviderStatus(),
    };
  }

  const turn = generateIntelligentTurn({
    userText: userText || '',
    prevContext: prevState.context,
    prevState,
    languageOverride: language,
    languageExplicit,
  });

  if (turn.unclear) {
    const nextAttempts = (prevState.unclearAttempts || 0) + 1;
    return {
      replyText: turn.displayText,
      spokenText: turn.spokenText,
      intent: turn.intent,
      language: turn.language,
      state: {
        ...prevState,
        unclearAttempts: nextAttempts,
      },
      unclear: true,
      suggestTextFallback: nextAttempts >= 2,
      assessmentCards: [],
      bimaCards: [],
      quickOptions: [],
      smartSuggestions: [],
      nextQuestion: prevState.pendingQuestion || null,
      providerStatus: turn.providerStatus,
    };
  }

  const nextTurnCount = (prevState.turnCount || 0) + 1;
  const updatedHistory = [
    ...prevState.history,
    {
      turn: nextTurnCount,
      role: 'family',
      text: userText || '',
      intent: turn.intent,
      fieldAnswered: turn.answeredPendingField || null,
    },
    {
      turn: nextTurnCount,
      role: 'assistant',
      text: turn.spokenText || turn.displayText,
      intent: turn.intent,
      askedField: turn.pendingQuestion?.field || null,
    },
  ].slice(-30);

  // Never terminate the conversation prematurely; preserve full pending-question & history state
  return {
    replyText: turn.displayText,
    spokenText: turn.spokenText,
    intent: turn.intent,
    language: turn.language,
    state: {
      sessionId: prevState.sessionId,
      language: turn.language,
      goal: turn.goal || prevState.goal || 'scheme_navigation',
      context: turn.context,
      pendingQuestion: turn.pendingQuestion !== undefined ? turn.pendingQuestion : prevState.pendingQuestion,
      unresolvedRequirements: turn.unresolvedRequirements || prevState.unresolvedRequirements || [],
      history: updatedHistory,
      unclearAttempts: 0,
      turnCount: nextTurnCount,
      completed: false,
    },
    unclear: false,
    privacyBlocked: Boolean(turn.privacyBlocked),
    suggestTextFallback: false,
    assessmentCards: turn.assessmentCards || [],
    bimaCards: turn.bimaCards || [],
    financialWarnings: turn.financialWarnings || [],
    aidStacker: turn.aidStacker || null,
    officialContacts: turn.officialContacts || null,
    hospitalNavigation: turn.hospitalNavigation || null,
    appealGuidance: turn.appealGuidance || null,
    dischargeChecklist: turn.dischargeChecklist || null,
    doctorPrep: turn.doctorPrep || null,
    actionPlan: turn.actionPlan || null,
    smartSuggestions: turn.smartSuggestions || [],
    quickOptions: turn.quickOptions || [],
    overlappingGuidance: turn.overlappingGuidance || [],
    nextQuestion: turn.nextQuestion || null,
    providerStatus: turn.providerStatus,
    retrievedCount: turn.retrievedCount || 0,
  };
}

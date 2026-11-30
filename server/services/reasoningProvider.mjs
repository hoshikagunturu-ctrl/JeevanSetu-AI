import { createEmptyContext, extractAndMergeContext } from './contextExtractor.mjs';
import { retrieveRelevantKnowledge } from './ragRetriever.mjs';
import { assessEligibility, OUTCOMES } from './eligibilityEngine.mjs';
import { validateSafety } from './safetyValidator.mjs';
import {
  computeUnresolvedRequirements,
  hasMinimumContextForRecommendation,
  HEALTH_CARD_OPTIONS,
  planNextFollowUp,
} from './questionPlanner.mjs';
import { detectFinancialWarnings } from './financialWarnings.mjs';
import { buildFinancialAidStack } from './aidStacker.mjs';
import {
  buildAppealGuidance,
  getAskDoctorPrep,
  getContextualSmartSuggestions,
  getDischargeChecklist,
  getHealthCardIntelligenceProfile,
  navigateHospitals,
  selectRelevantContacts,
} from './assistanceWorkflows.mjs';
import { generateActionPlan } from './actionPlanGenerator.mjs';

export function getReasoningProviderStatus() {
  const geminiEnabledFlag = (process.env.ENABLE_GEMINI_PROVIDER || '').toLowerCase() === 'true';
  const geminiAgeConfirmed =
    (process.env.GEMINI_AGE_ELIGIBILITY_CONFIRMED || '').toLowerCase() === 'true';
  const hasGeminiKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const geminiActive = geminiEnabledFlag && geminiAgeConfirmed && hasGeminiKey;

  return {
    activeProvider: geminiActive ? 'gemini-with-verified-rag' : 'verified-rag-and-rules',
    geminiActive: false, // Kept inactive until age and provider terms eligibility are confirmed
    geminiConfigured: hasGeminiKey,
    reason:
      'Gemini remains inactive until age and provider terms eligibility are confirmed. Navigation, eligibility, warnings, and action plans are grounded deterministically in verified government rules and RAG retrieval.',
  };
}

function stripUrlsForSpeech(text) {
  return (text || '')
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatContextSummary(ctx, lang) {
  const parts = [];
  if (ctx.patientRelationship) parts.push(ctx.patientRelationship);
  if (ctx.patientAgeDetails?.displayLabel) parts.push(ctx.patientAgeDetails.displayLabel);
  else if (ctx.patientAge !== null) parts.push(lang === 'te' ? `${ctx.patientAge} ఏళ్లు` : `age ${ctx.patientAge}`);
  if (ctx.district) parts.push(ctx.district);
  else if (ctx.state) parts.push(ctx.state);
  if (ctx.professionLabel) parts.push(ctx.professionLabel);
  else if (ctx.employmentType) parts.push(ctx.employmentType.replace(/_/g, ' '));
  return parts.join(', ');
}

function inferConversationGoal(intent, prevGoal = 'scheme_navigation') {
  if (intent === 'urgent_emergency') return 'urgent_triage';
  if (intent === 'health_card_identification') return 'health_card_intelligence';
  if (intent === 'bill_review_request') return 'bill_review';
  if (intent === 'claim_rejection_or_procedure') return 'claim_appeal';
  if (intent === 'hospital_empanelment') return 'hospital_search';
  if (intent === 'insurance_bima_question') return 'insurance_guidance';
  if (intent === 'action_plan_request') return 'action_plan';
  if (intent === 'correction' || intent === 'off_topic' || intent === 'unclear') return prevGoal;
  return 'scheme_navigation';
}

function buildPendingQuestionState(followUp, turnNumber) {
  if (!followUp) return null;
  return {
    questionId: followUp.questionId || `q_${followUp.field}`,
    field: followUp.field,
    promptText: followUp.prompt,
    expectedType: followUp.expectedType || 'text',
    acceptedOptions: followUp.acceptedOptions || [],
    askedAtTurn: turnNumber,
  };
}

function formatAgeAckLabel(ctx, lang) {
  const parts = [];
  if (ctx.patientAgeDetails?.displayLabel) parts.push(ctx.patientAgeDetails.displayLabel);
  else if (ctx.patientAge !== null) parts.push(lang === 'te' ? `${ctx.patientAge} ఏళ్లు` : `${ctx.patientAge} years`);
  if (ctx.professionLabel && ctx.profession !== 'other') parts.push(ctx.professionLabel);
  return parts.join(', ');
}

function buildNavigatorResponse({ intent, ctx, rag, eligibility, lang, clarificationNeeded }) {
  const top = eligibility.topRelevant.slice(0, 3);
  const notEligible = eligibility.notMeetingRequirements.filter((a) =>
    ['ap-ehs', 'cghs', 'echs', 'esic', 'ab-pmjay-vaya-vandana', 'ap-ntr-vaidya-seva'].includes(a.schemeId)
  );
  const followUp = planNextFollowUp(ctx, lang);
  const readyToRecommend = hasMinimumContextForRecommendation(ctx, intent);

  const warnings = readyToRecommend ? detectFinancialWarnings(ctx, top) : [];
  const aidStacker = readyToRecommend ? buildFinancialAidStack(ctx, eligibility.assessments) : null;
  const contactsData = selectRelevantContacts(ctx, top, intent);
  const hospitalNav =
    intent === 'hospital_empanelment' || ctx.hospitalType || ctx.district ? navigateHospitals(ctx) : null;
  const smartSuggestions = getContextualSmartSuggestions(ctx, intent, lang);
  const unresolvedRequirements = computeUnresolvedRequirements(ctx, eligibility.assessments);

  // Urgent emergency override
  if (intent === 'urgent_emergency') {
    const spokenText =
      lang === 'te'
        ? 'ఇది అత్యవసర వైద్య పరిస్థితిగా కనిపిస్తోంది. దయచేసి బీమా తనిఖీ కోసం ఆలస్యం చేయకుండా వెంటనే 108 లేదా 112 కు కాల్ చేసి సమీపంలోని ఆసుపత్రి ఎమర్జెన్సీకి వెళ్లండి.'
        : 'This sounds like an urgent medical emergency. Please do not delay care to check insurance — call 108 or 112 immediately and go to the nearest emergency hospital.';
    return {
      spokenText,
      displayText: `${spokenText}\n\nEmergency Ambulance: 108 | National Emergency: 112`,
      assessmentCards: [],
      bimaCards: [],
      financialWarnings: warnings,
      officialContacts: contactsData,
      hospitalNavigation: navigateHospitals(ctx),
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Action plan explicit request
  if (intent === 'action_plan_request') {
    const plan = generateActionPlan({ ctx, eligibility });
    const spokenText =
      lang === 'te'
        ? 'మీ వ్యక్తిగత హెల్త్‌కేర్ సహాయ యాక్షన్ ప్లాన్ సిద్ధంగా ఉంది. ప్రధానంగా ఆసుపత్రి ఆరోగ్య మిత్ర లేదా ఆయుష్మాన్ కౌంటర్‌లో ధృవీకరణ మరియు డాక్యుమెంట్లను సిద్ధం చేయండి. మీకు ఇంకా ఏమైనా సందేహాలు ఉంటే అడగండి.'
        : 'Your personalized Healthcare Assistance Action Plan is ready below. Key next steps include verifying your top matched scheme or employer cover, preparing your documents, and checking hospital empanelment. You can continue asking questions anytime.';
    return {
      spokenText,
      displayText: `${spokenText}\n\nAction Plan Summary:\n• ${plan.sections.immediateNext24Hours.join('\n• ')}`,
      assessmentCards: top,
      bimaCards: [],
      financialWarnings: warnings,
      aidStacker,
      officialContacts: contactsData,
      hospitalNavigation: navigateHospitals(ctx),
      actionPlan: plan,
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Discharge checklist request
  if (intent === 'discharge_prep') {
    const discharge = getDischargeChecklist();
    const spokenText =
      lang === 'te'
        ? 'డిశ్చార్జ్ సమయంలో సంతకం చేసిన డిశ్చార్జ్ సమ్మరీ, అంశాల వారీ తుది బిల్లు, పేమెంట్ రసీదులు మరియు TPA/ఆరోగ్య మిత్ర ఆమోద పత్రాన్ని తప్పకుండా తీసుకోండి.'
        : 'Before hospital discharge, collect your signed discharge summary, complete itemized final bill, all payment receipts, and the final cashless approval letter.';
    return {
      spokenText,
      displayText: `${spokenText}\n\n• ${discharge.items.join('\n• ')}`,
      assessmentCards: top.slice(0, 2),
      dischargeChecklist: discharge,
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Ask-the-doctor prep request
  if (intent === 'doctor_prep') {
    const prep = getAskDoctorPrep();
    const spokenText =
      lang === 'te'
        ? 'డాక్టర్ మరియు ఆసుపత్రి కౌంటర్‌ను మొత్తం అంచనా ఖర్చు, ప్యాకేజీలో లేని కన్జ్యూమబుల్స్ మరియు క్యాష్‌లెస్ ప్రీ-ఆథరైజేషన్ గురించి అడగండి.'
        : 'Ask the treating team for a written cost estimate, whether the hospital is empaneled for your exact procedure, and which consumables fall outside the cashless package.';
    return {
      spokenText,
      displayText: `${spokenText}\n\n• ${prep.questions.join('\n• ')}`,
      assessmentCards: top.slice(0, 2),
      doctorPrep: prep,
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Bill Shield interactive Q&A (why RED/AMBER, confirmed gap, clarify items, card coverage)
  if (intent === 'bill_question_qa') {
    const bill = ctx.activeBillSummary || null;
    if (bill) {
      const reds = (bill.findings || []).filter((f) => f.level === 'RED');
      const ambers = (bill.findings || []).filter((f) => f.level === 'AMBER');
      const redAmt = bill.confirmedDiscrepancyAmount || 0;
      const redSummary = reds.length
        ? reds.map((f) => `${f.description} (${f.calculationNote})`).join('; ')
        : 'None detected in current entries';
      const amberSummary = ambers.length
        ? ambers.map((f) => `${f.description} (₹${(f.amount || 0).toLocaleString('en-IN')})`).join('; ')
        : 'No ambiguous AMBER items detected';

      const spokenText =
        lang === 'te'
          ? `ప్రస్తుతం పరిశీలించిన బిల్లులో నిర్ధారించబడిన RED లెక్కల తేడా ₹${redAmt.toLocaleString('en-IN')} (${reds.length} అంశాలు). వివరణ అడగవలసిన AMBER అంశాలు ${ambers.length} ఉన్నాయి: ${amberSummary}. మీ ఆరోగ్య కార్డు ఈ ఖర్చులను కవర్ చేస్తుందో లేదో ఆసుపత్రి ఆరోగ్య మిత్ర లేదా TPA కౌంటర్‌తో తనిఖీ చేయండి.`
          : `In this analyzed bill, the confirmed RED arithmetic discrepancy is ₹${redAmt.toLocaleString('en-IN')} across ${reds.length} item(s): ${redSummary}. There are also ${ambers.length} AMBER item(s) needing polite clarification (uncertain, not guaranteed savings): ${amberSummary}.`;

      const displayLines = [
        spokenText,
        reds.length > 0 ? `RED (Confirmed Calculation Difference: ₹${redAmt.toLocaleString('en-IN')}): ${redSummary}` : null,
        ambers.length > 0 ? `AMBER (To Clarify — Uncertain): ${amberSummary}` : null,
        'Contact first: Hospital Billing Desk / TPA Cashless Counter. If insured grievance persists: AP 104 · PM-JAY 14555 · IRDAI 155255.',
      ].filter(Boolean);

      return {
        spokenText,
        displayText: displayLines.join('\n\n'),
        assessmentCards: top.slice(0, 2),
        bimaCards: [],
        financialWarnings: warnings,
        officialContacts: contactsData,
        smartSuggestions,
        quickOptions: [],
        unresolvedRequirements,
      };
    }

    const spokenText =
      lang === 'te'
        ? 'బిల్ షీల్డ్ లో RED అంటే నిర్ధారించబడిన లెక్కల తప్పు (ఉదా: qty × ధర తేడా), AMBER అంటే నకిలీ లేదా కన్జ్యూమబుల్స్ గురించి కౌంటర్‌లో వివరణ అడగవలసినవి, GREEN అంటే లెక్క సరిపోయినవి. దయచేసి బిల్ షీల్డ్‌లో బిల్లును లోడ్ చేసి నన్ను ప్రశ్న అడగండి.'
        : 'In Bill Shield, RED indicates a confirmed arithmetic mismatch (e.g., qty × unit price or missing discount), AMBER flags uncertain items to politely clarify (possible duplicates, unexplained consumables, or estimate jumps), and GREEN means mathematically consistent. Open a sample or your bill in Bill Shield and ask me about any item!';
    return {
      spokenText,
      displayText: spokenText,
      assessmentCards: top.slice(0, 2),
      officialContacts: contactsData,
      smartSuggestions,
      quickOptions: [],
      unresolvedRequirements,
    };
  }

  // Bill Shield direct entry
  if (intent === 'bill_review_request') {
    const spokenText =
      lang === 'te'
        ? 'ఆసుపత్రి బిల్లును తనిఖీ చేయడానికి మీరు బిల్ షీల్డ్ పేజీకి వెళ్లి బిల్లు వివరాలను నమోదు చేయవచ్చు లేదా టెక్స్ట్‌ను పేస్ట్ చేయవచ్చు.'
        : 'You can check itemized charges, duplicate entries, and arithmetic differences directly in Bill Shield without completing an eligibility questionnaire first.';
    return {
      spokenText,
      displayText: `${spokenText}\n\nClick "Open Bill Shield Analyzer" below to review your itemized statement.`,
      assessmentCards: [],
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Hospital Empanelment & Navigation
  if (intent === 'hospital_empanelment') {
    const nav = navigateHospitals(ctx);
    const topNames = top.map((t) => (lang === 'te' ? t.teluguName : t.officialName)).slice(0, 2).join(', ');
    const spokenText =
      lang === 'te'
        ? `ఒక ఆసుపత్రిలో పథకం చెల్లుతుందో లేదో తెలుసుకోవడానికి ఆసుపత్రిలోని ఆరోగ్య మిత్ర లేదా ఆయుష్మాన్ మిత్ర కౌంటర్‌లో, లేదా 104 / 14555 హెల్ప్‌లైన్ ద్వారా తనిఖీ చేయాలి.${topNames ? ` మీ వివరాల ప్రకారం ${topNames} పథకాలను తనిఖీ చేయవచ్చు.` : ''}`
        : `To confirm whether a hospital accepts your scheme, verify at the hospital's Aarogya Mitra or Ayushman Mitra desk or call 104 or 14555.${topNames ? ` Check empanelment for ${topNames}.` : ''}`;
    return {
      spokenText,
      displayText: `${spokenText}\n\n${nav.empanelmentVerificationNote}`,
      assessmentCards: top,
      bimaCards: rag.concepts.map((c) => c.concept),
      financialWarnings: warnings,
      officialContacts: contactsData,
      hospitalNavigation: nav,
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Claim rejection & appeal workflow
  if (intent === 'claim_rejection_or_procedure') {
    const claimConcept =
      rag.concepts.find((c) => c.concept.id === 'waiting-periods-ped-moratorium')?.concept ||
      rag.concepts[0]?.concept;
    const appeal = buildAppealGuidance({
      patientRelation: ctx.patientRelationship || 'the patient',
    });
    const spokenText =
      lang === 'te'
        ? 'క్లెయిమ్ తిరస్కరించబడితే, లిఖితపూర్వక కారణం అడగండి, డాక్టర్ వివరణ పత్రాన్ని జత చేసి ఇన్సూరెన్స్ గ్రీవెన్స్ ఆఫీసర్ (GRO) కు అప్పీల్ చేయండి, పరిష్కారం కాకపోతే 155255 వద్ద IRDAI బీమా భరోసాను సంప్రదించండి.'
        : 'If a claim is rejected, request the written rejection clause, attach a clarifying letter from the treating doctor, submit an appeal to the insurer Grievance Redressal Officer, and escalate to IRDAI Bima Bharosa at 155255 if unresolved.';
    return {
      spokenText,
      displayText: claimConcept
        ? `${spokenText}\n\n${claimConcept.points.join('\n• ')}`
        : spokenText,
      assessmentCards: top.slice(0, 2),
      bimaCards: claimConcept ? [claimConcept] : [],
      appealGuidance: appeal,
      officialContacts: contactsData,
      financialWarnings: warnings,
      smartSuggestions,
      quickOptions: [],
    };
  }

  // Goal-First Health Card Intelligence workflow ("I have a health card")
  if (intent === 'health_card_identification') {
    if (!ctx.healthCardType) {
      const cardPrompt =
        lang === 'te'
          ? 'మీ కార్డుపై ఏ పథకం లేదా జారీ చేసిన సంస్థ పేరు ఉంది? దయచేసి కార్డు నంబర్, ఆధార్ లేదా ABHA అంకెలు చెప్పకండి — కార్డు రకం మాత్రమే ఎంచుకోండి.'
          : 'Which scheme or issuing body is printed on your health card? Please do NOT enter Aadhaar, ABHA, or raw card numbers — just choose or name the card type.';
      return {
        spokenText: cardPrompt,
        displayText: `${cardPrompt}\n\n• Privacy reminder: Never enter Aadhaar, ABHA, or card digits.\n• Select one of the card types below or choose "Not Sure / Check Card" for visual identification tips.`,
        assessmentCards: [],
        bimaCards: [],
        financialWarnings: [],
        smartSuggestions,
        quickOptions: HEALTH_CARD_OPTIONS,
        nextQuestion: {
          questionId: 'ask_health_card_type',
          field: 'healthCardType',
          expectedType: 'health_card',
          prompt: cardPrompt,
          quickOptions: HEALTH_CARD_OPTIONS,
          acceptedOptions: HEALTH_CARD_OPTIONS.map((o) => o.label),
        },
        unresolvedRequirements: ['healthCardType'],
      };
    }

    const profile = getHealthCardIntelligenceProfile(ctx.healthCardType);
    const matchingSchemeCard = profile.schemeId
      ? eligibility.assessments.find((a) => a.schemeId === profile.schemeId)
      : null;
    const cardAssessments = matchingSchemeCard ? [matchingSchemeCard, ...top.filter((t) => t.schemeId !== profile.schemeId).slice(0, 1)] : top.slice(0, 2);
    const cardActionPlan = generateActionPlan({ ctx, eligibility });
    const cardHospitalNav = navigateHospitals(ctx);
    const spokenText = lang === 'te' ? profile.spokenTe : profile.spokenEn;
    const displayLines = [
      `${lang === 'te' ? profile.teluguTitle : profile.title}`,
      `Coverage / Limit: ${profile.coverageLimit}`,
      `Cashless Insurance Status: ${profile.isCashlessInsurance ? 'Cashless hospitalization scheme/cover (subject to empanelment & active verification)' : 'Digital Health ID / Identification Guidance — NOT automatic cashless treatment cover'}`,
      `What it covers: ${profile.whatItCovers}`,
      `Key conditions: ${profile.conditions}`,
      `How to verify safely (without sharing card numbers here): ${profile.verifySteps}`,
      `At the hospital: ${profile.hospitalUsage}`,
      `Documents to carry: ${profile.documents.join(', ')}`,
      `If cashless is refused / unsure: ${profile.refusalNextSteps}`,
      `Official Source & Helpline: ${profile.helpline} | ${profile.officialUrl}`,
    ];

    return {
      spokenText,
      displayText: displayLines.join('\n\n'),
      assessmentCards: cardAssessments,
      bimaCards: rag.concepts.map((c) => c.concept),
      financialWarnings: warnings,
      aidStacker,
      officialContacts: contactsData,
      hospitalNavigation: cardHospitalNav,
      actionPlan: cardActionPlan,
      smartSuggestions,
      quickOptions: [],
      unresolvedRequirements,
    };
  }

  // Bima / Insurance concept question
  if (intent === 'insurance_bima_question') {
    const concepts = rag.concepts.map((c) => c.concept);
    const primary = concepts[0];
    if (ctx.bimaContext === 'life' || ctx.bimaContext === 'accident') {
      const spokenText =
        lang === 'te'
          ? 'మీరు చెప్పిన జీవిత బీమా లేదా ప్రమాద బీమా సాధారణ అనారోగ్య ఆసుపత్రి చికిత్స బిల్లులను చెల్లించవు. ఆసుపత్రి ఖర్చులకు ఆరోగ్య బీమా లేదా NTR వైద్య సేవ / ఆయుష్మాన్ భారత్ వంటి పథకాలను తనిఖీ చేయాలి.'
          : 'Life insurance and personal accident policies do not pay regular illness hospitalization bills. Only health insurance or a public health scheme covers general inpatient hospitalization.';
      return {
        spokenText,
        displayText: `${spokenText}${followUp ? `\n\nNext helpful question: ${followUp.prompt}` : ''}`,
        assessmentCards: top.slice(0, 2),
        bimaCards: concepts,
        financialWarnings: warnings,
        officialContacts: contactsData,
        smartSuggestions,
        quickOptions: followUp?.quickOptions || [],
        nextQuestion: followUp,
      };
    }

    const spokenText = primary
      ? lang === 'te'
        ? primary.teluguSummary || primary.summary
        : primary.summary
      : lang === 'te'
        ? 'బీమాలో ఆరోగ్య బీమా, జీవిత బీమా మరియు ప్రమాద బీమా వేర్వేరుగా ఉంటాయి. ఆసుపత్రి ఖర్చులకు ఆరోగ్య బీమా మాత్రమే వర్తిస్తుంది.'
        : 'In India, health insurance covers hospitalization, whereas life and accident policies serve different purposes. Could you share whether your policy is health, life, or employer coverage?';

    return {
      spokenText,
      displayText: primary ? `${spokenText}\n\n• ${primary.points.join('\n• ')}` : spokenText,
      assessmentCards: top.slice(0, 2),
      bimaCards: concepts,
      officialContacts: contactsData,
      smartSuggestions,
      quickOptions: followUp?.quickOptions || [],
      nextQuestion: followUp,
    };
  }

  // Handle ambiguous "Other" answer politely without rejecting
  if (clarificationNeeded?.reason === 'other_ambiguous') {
    const clarifyPrompt =
      lang === 'te'
        ? 'సరే — దయచేసి ఏ రకమైన పని లేదా ఆదాయ మార్గమో (ఉదా: రోజువారీ కూలీ, చిన్న వ్యాపారం, గృహిణి, లేదా ప్రైవేట్ కాంట్రాక్ట్) చిన్నగా చెప్పగలరా, లేదా నేరుగా రాష్ట్రం మరియు రేషన్ కార్డు వివరాలు చెప్పండి.'
        : 'Got it — could you briefly share the occupation type (for example daily wage, business owner, homemaker, or contract worker), or share your state and whether your family holds a ration card?';
    return {
      spokenText: clarifyPrompt,
      displayText: `${formatContextSummary(ctx, lang) ? `Understood so far: ${formatContextSummary(ctx, lang)}\n\n` : ''}${clarifyPrompt}`,
      assessmentCards: [],
      bimaCards: [],
      financialWarnings: [],
      smartSuggestions: [],
      quickOptions: followUp?.quickOptions || [],
      nextQuestion: followUp || {
        questionId: 'ask_location_state',
        field: 'state',
        expectedType: 'location',
        prompt: clarifyPrompt,
        quickOptions: [],
        acceptedOptions: [],
      },
      unresolvedRequirements,
    };
  }

  // Premature recommendation guard (Section 1 & Section 5):
  // If user only provided minimal input (e.g. just age "21" or bare "Student"), gather context naturally first!
  if (!readyToRecommend && followUp) {
    const ackLabel = formatAgeAckLabel(ctx, lang);
    const minorNote = ctx.isMinor
      ? lang === 'te'
        ? 'మైనర్ల విషయంలో తల్లిదండ్రులు లేదా సంరక్షకుల సహాయంతో ముందుకు వెళ్లడం మంచిది. '
        : 'Since the patient is a minor, involving a parent or legal guardian is recommended. '
      : '';

    const spokenText =
      lang === 'te'
        ? `${ackLabel ? `సరే, ${ackLabel} అని అర్థమైంది. ` : ''}${minorNote}${followUp.prompt}`
        : `${ackLabel ? `Understood (${ackLabel}). ` : ''}${minorNote}${followUp.prompt}`;

    return {
      spokenText,
      displayText: `${formatContextSummary(ctx, lang) ? `Understood so far: ${formatContextSummary(ctx, lang)}\n\n` : ''}${spokenText}`,
      assessmentCards: [],
      bimaCards: [],
      financialWarnings: [],
      smartSuggestions: [],
      quickOptions: followUp.quickOptions || [],
      nextQuestion: followUp,
      unresolvedRequirements,
    };
  }

  // Full Navigator Assessment + Action Plan when sufficient context exists
  const primary = top[0];
  const secondary = top[1];
  const overlapNote = eligibility.overlappingGuidance[0] || '';
  const excludedWarning =
    ctx.patientRelationship === 'son' &&
    ctx.patientAge !== null &&
    ctx.patientAge >= 25 &&
    !ctx.disabilityDisclosed &&
    (ctx.employmentType === 'central_govt' || ctx.employmentType === 'state_govt')
      ? lang === 'te'
        ? 'గమనిక: 25 సంవత్సరాలు దాటిన కుమారుడికి సాధారణంగా CGHS/EHS డిపెండెంట్ అర్హత ఉండదు (శాశ్వత వైకల్యం ఉన్నట్లయితే తప్ప).'
        : 'Important: Under CGHS/EHS rules, a son aged 25 or above generally does not qualify as a dependant unless certified permanently disabled.'
      : '';

  if (top.length === 0) {
    const fallbackSchemes = eligibility.assessments
      .filter((a) => ['ap-cmrf', 'pmnrf', 'mohfw-ran'].includes(a.schemeId))
      .slice(0, 3);
    const spokenText =
      lang === 'te'
        ? 'మీ పరిస్థితికి సాధారణ ప్రభుత్వ బీమా పథకాలు నేరుగా వర్తించకపోయినా, AP CMRF, PMNRF లేదా ఆసుపత్రి సోషల్ వర్కర్ సహాయాన్ని పరిశీలించవచ్చు. మీ తదుపరి వివరాలు చెప్పండి.'
        : 'Even if standard public insurance does not appear to match directly, we can explore hospital social welfare concessions, AP CMRF, or PMNRF.';
    return {
      spokenText,
      displayText: `${spokenText}${followUp ? `\n\n${followUp.prompt}` : ''}`,
      assessmentCards: fallbackSchemes,
      bimaCards: [],
      financialWarnings: warnings,
      aidStacker,
      officialContacts: contactsData,
      smartSuggestions,
      quickOptions: followUp?.quickOptions || [],
      nextQuestion: followUp,
    };
  }

  const primaryName = lang === 'te' ? primary.teluguName : primary.officialName;
  const secondaryName = secondary ? (lang === 'te' ? secondary.teluguName : secondary.officialName) : null;

  const spokenParts = [];
  if (excludedWarning) spokenParts.push(excludedWarning);

  if (lang === 'te') {
    const statusText =
      primary.outcome === OUTCOMES.POTENTIALLY_ELIGIBLE
        ? `మీ వివరాల ప్రకారం ${primaryName} (${primary.coverageLimits}) వర్తించే అవకాశం ఉంది.`
        : `మీ పరిస్థితికి ${primaryName} ను అధికారికంగా తనిఖీ చేయవచ్చు.`;
    spokenParts.push(statusText);
    if (secondaryName && secondary.outcome === OUTCOMES.POTENTIALLY_ELIGIBLE) {
      spokenParts.push(`అలాగే ${secondaryName} కూడా పరిశీలించవచ్చు.`);
    }
    if (followUp) {
      spokenParts.push(followUp.prompt);
    } else {
      spokenParts.push('మీ పూర్తి యాక్షన్ ప్లాన్ మరియు అధికారిక హెల్ప్‌లైన్‌లు క్రింద సిద్ధంగా ఉన్నాయి. ఇంకా ఏమైనా ప్రశ్నలు ఉంటే అడగండి.');
    }
  } else {
    const statusText =
      primary.outcome === OUTCOMES.POTENTIALLY_ELIGIBLE
        ? `Based on what you shared, ${primaryName} (${primary.coverageLimits}) appears potentially applicable.`
        : `Based on your details, ${primaryName} is worth verifying officially.`;
    spokenParts.push(statusText);
    if (secondaryName && secondary.outcome === OUTCOMES.POTENTIALLY_ELIGIBLE) {
      spokenParts.push(`You may also review ${secondaryName}.`);
    }
    if (overlapNote) spokenParts.push(overlapNote);
    if (followUp) {
      spokenParts.push(followUp.prompt);
    } else {
      spokenParts.push('Your personalized Healthcare Action Plan, warnings, and verified helplines are ready below. You can keep asking questions anytime.');
    }
  }

  const actionPlan = !followUp ? generateActionPlan({ ctx, eligibility }) : null;
  const spokenText = stripUrlsForSpeech(spokenParts.join(' '));
  const ctxLine = formatContextSummary(ctx, lang);
  const displayLines = [
    ctxLine ? `${lang === 'te' ? 'అర్థమైన వివరాలు' : 'Understood context'}: ${ctxLine}` : null,
    ctx.isMinor ? (lang === 'te' ? 'గమనిక: మైనర్ రోగి కాబట్టి తల్లిదండ్రుల/సంరక్షకుల పర్యవేక్షణ సూచించబడింది.' : 'Minor patient note: Parent or guardian involvement is recommended.') : null,
    excludedWarning || null,
    overlapNote || null,
    `${lang === 'te' ? 'ప్రాథమిక అంచనా' : 'Preliminary Assessment'}: ${primary.officialName} — ${primary.outcome}. ${primary.whyApplies}`,
    notEligible.length > 0 && (ctx.employmentType || (ctx.patientAge !== null && ctx.patientAge >= 70))
      ? `${lang === 'te' ? 'పరిమితి గమనిక' : 'Eligibility Exclusion Note'}: ${notEligible[0].officialName} — ${notEligible[0].whyApplies}`
      : null,
    followUp
      ? `${lang === 'te' ? 'తదుపరి ప్రశ్న' : 'Next Helpful Question'}: ${followUp.prompt}`
      : `${lang === 'te' ? 'తదుపరి చర్య' : 'Recommended Next Action'}: ${primary.nextAction}`,
    'Note: Preliminary guidance only — official hospital/portal verification is required.',
  ].filter(Boolean);

  return {
    spokenText,
    displayText: displayLines.join('\n\n'),
    assessmentCards: top,
    bimaCards: rag.concepts.map((c) => c.concept),
    financialWarnings: warnings,
    aidStacker,
    officialContacts: contactsData,
    hospitalNavigation: hospitalNav,
    actionPlan,
    smartSuggestions,
    quickOptions: followUp?.quickOptions || [],
    nextQuestion: followUp,
    unresolvedRequirements,
  };
}

export function generateIntelligentTurn({
  userText,
  prevContext,
  prevState = null,
  languageOverride,
  languageExplicit = false,
}) {
  const baseContext = prevContext || createEmptyContext(languageOverride || 'te');
  const activePending = prevState?.pendingQuestion || null;
  const {
    context: mergedContext,
    intent,
    language: detectedLang,
    answeredPendingField,
    clarificationNeeded,
  } = extractAndMergeContext(userText, baseContext, activePending);

  // Respect explicit language toggle OR clear user language without forcing Telugu onto English replies
  const hasTeluguScript = /[\u0C00-\u0C7F]/.test(userText || '');
  const hasClearEnglishSentence =
    /\b(i\s+am|my\s+|are\s+you|please|what\s+|which\s+|how\s+|can\s+i|check\s+|hospital|scheme|insurance|years?\s*old|months?\s*old|days?\s*old|student|employed|retired|farmer|doctor|teacher)\b/i.test(
      userText || ''
    ) && !/\b(nanna|amma|koduku|kuthuru|vayassu|naku|naaku|kadu|kaadu|undi|ledu|cheppandi|papa|babu)\b/i.test(userText || '');

  let effectiveLang = baseContext.language || detectedLang;
  if (languageExplicit && languageOverride) {
    effectiveLang = languageOverride;
  } else if (hasTeluguScript) {
    effectiveLang = 'te';
  } else if (hasClearEnglishSentence) {
    effectiveLang = 'en';
  } else if (languageOverride && (prevState?.turnCount || 0) === 0 && detectedLang === languageOverride) {
    effectiveLang = languageOverride;
  } else {
    effectiveLang = detectedLang || baseContext.language || 'te';
  }
  mergedContext.language = effectiveLang;

  if (intent === 'privacy_alert') {
    const msg =
      effectiveLang === 'te'
        ? 'భద్రతా కారణాల వల్ల దయచేసి ఆధార్, ABHA లేదా బ్యాంక్ నంబర్లను చెప్పకండి. మేము వాటిని సేవ్ చేయము. దయచేసి మీ పరిస్థితిని సాధారణ వివరాలతో చెప్పండి.'
        : 'For your privacy, please do not share Aadhaar, ABHA, or bank account numbers. We do not store identifiers. Please describe your situation without ID numbers.';
    return {
      ...validateSafety({ spokenText: msg, displayText: msg }),
      intent,
      language: effectiveLang,
      context: mergedContext,
      goal: inferConversationGoal(intent, prevState?.goal),
      nextQuestion: activePending ? { ...activePending, prompt: activePending.promptText, quickOptions: [] } : null,
      answeredPendingField: null,
      unclear: false,
      privacyBlocked: true,
      providerStatus: getReasoningProviderStatus(),
      retrievedCount: 0,
    };
  }

  if (intent === 'unclear') {
    const msg =
      effectiveLang === 'te'
        ? 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.'
        : 'Sorry, I could not hear that clearly. Please try speaking again.';
    return {
      ...validateSafety({ spokenText: msg, displayText: msg }),
      intent,
      language: effectiveLang,
      context: mergedContext,
      goal: inferConversationGoal(intent, prevState?.goal),
      nextQuestion: activePending ? { ...activePending, prompt: activePending.promptText, quickOptions: [] } : null,
      answeredPendingField: null,
      unclear: true,
      providerStatus: getReasoningProviderStatus(),
      retrievedCount: 0,
    };
  }

  if (intent === 'off_topic') {
    const pendingReminder = activePending?.promptText
      ? effectiveLang === 'te'
        ? ` మీ మునుపటి ప్రశ్నకు కొనసాగింపుగా: ${activePending.promptText}`
        : ` Continuing from earlier: ${activePending.promptText}`
      : '';
    const msg =
      effectiveLang === 'te'
        ? `నేను ఆరోగ్య పథకాలు, ఆసుపత్రి బిల్లులు మరియు ఆరోగ్య బీమా సహాయం గురించి మాత్రమే మార్గదర్శకత్వం ఇవ్వగలను.${pendingReminder || ' మీ కుటుంబానికి ఆసుపత్రి ఖర్చులు లేదా ప్రభుత్వ పథకాల గురించి ఏదైనా సహాయం కావాలా?'}`
        : `I specialize in healthcare financial assistance, government health schemes, hospital bills, and insurance guidance.${pendingReminder || ' How can I help your family with a healthcare expense or scheme question?'}`;
    return {
      ...validateSafety({ spokenText: msg, displayText: msg }),
      intent,
      language: effectiveLang,
      context: mergedContext,
      goal: inferConversationGoal(intent, prevState?.goal),
      nextQuestion: activePending ? { ...activePending, prompt: activePending.promptText, quickOptions: [] } : null,
      answeredPendingField: null,
      unclear: false,
      providerStatus: getReasoningProviderStatus(),
      retrievedCount: 0,
    };
  }

  const rag = retrieveRelevantKnowledge(userText, mergedContext, 6);
  const eligibility = assessEligibility(mergedContext);
  const draft = buildNavigatorResponse({
    intent,
    ctx: mergedContext,
    rag,
    eligibility,
    lang: effectiveLang,
    clarificationNeeded,
  });

  if (draft.nextQuestion?.field) {
    mergedContext._lastAskedField = draft.nextQuestion.field;
  } else {
    mergedContext._lastAskedField = null;
  }

  const validated = validateSafety(draft);
  const nextTurnNumber = (prevState?.turnCount || 0) + 1;

  return {
    ...draft,
    ...validated,
    intent,
    language: effectiveLang,
    context: mergedContext,
    goal: inferConversationGoal(intent, prevState?.goal),
    pendingQuestion: buildPendingQuestionState(draft.nextQuestion, nextTurnNumber),
    answeredPendingField,
    unresolvedRequirements: draft.unresolvedRequirements || computeUnresolvedRequirements(mergedContext, eligibility.assessments),
    unclear: false,
    providerStatus: getReasoningProviderStatus(),
    retrievedCount: rag.schemes.length + rag.concepts.length,
    overlappingGuidance: eligibility.overlappingGuidance,
  };
}

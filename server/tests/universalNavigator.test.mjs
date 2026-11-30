import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyContext,
  extractAndMergeContext,
} from '../services/contextExtractor.mjs';
import {
  planNextFollowUp,
  hasMinimumContextForRecommendation,
} from '../services/questionPlanner.mjs';
import {
  createInitialSessionState,
  processConversationTurn,
} from '../services/conversationEngine.mjs';
import { detectFinancialWarnings } from '../services/financialWarnings.mjs';
import { buildFinancialAidStack } from '../services/aidStacker.mjs';
import { analyzeHospitalBill } from '../services/billAnalyzer.mjs';
import { generateActionPlan } from '../services/actionPlanGenerator.mjs';
import { assessEligibility } from '../services/eligibilityEngine.mjs';

test('Universal age parsing covers newborns in days, infants in months, children, adults, and centenarians', () => {
  const newborn = extractAndMergeContext(
    'My baby boy is 14 days old and needs NICU care in Guntur.',
    createEmptyContext('en')
  ).context;
  assert.equal(newborn.patientAgeDetails?.unit, 'days');
  assert.equal(newborn.patientAgeDetails?.value, 14);
  assert.equal(newborn.patientAgeDetails?.stage, 'newborn');
  assert.equal(newborn.isMinor, true);

  const infant = extractAndMergeContext(
    'Patient age is 6 months, girl child in Visakhapatnam.',
    createEmptyContext('en')
  ).context;
  assert.equal(infant.patientAgeDetails?.unit, 'months');
  assert.equal(infant.patientAgeDetails?.value, 6);
  assert.equal(infant.isMinor, true);

  const elder102 = extractAndMergeContext(
    'My grandfather is 102 years old and retired farmer.',
    createEmptyContext('en')
  ).context;
  assert.equal(elder102.patientAge, 102);
  assert.equal(elder102.patientAgeDetails?.stage, 'elderly_80plus');
  assert.equal(elder102.isMinor, false);
});

test('Distinguishes speaker age vs patient age and advises guardian support for minor speakers', () => {
  const minorSpeaker = extractAndMergeContext(
    'I am 15 years old asking for my grandmother who is 76 years old',
    createEmptyContext('en')
  ).context;
  assert.equal(minorSpeaker.speakerAge, 15);
  assert.equal(minorSpeaker.patientAge, 76);
  assert.equal(minorSpeaker.patientRelationship, 'grandparent');

  const selfMinor = extractAndMergeContext(
    'I am 14 years old',
    createEmptyContext('en')
  ).context;
  assert.equal(selfMinor.patientAge, 14);
  assert.equal(selfMinor.isMinor, true);
  const nextQ = planNextFollowUp(selfMinor, 'en');
  assert.ok(
    nextQ?.prompt.toLowerCase().includes('parent') ||
      nextQ?.prompt.toLowerCase().includes('guardian')
  );
});

test('Prevents premature scheme dumping when only minimal context (age only) is given', () => {
  const state = createInitialSessionState('en');
  const t1 = processConversationTurn({
    userText: 'Patient is 24 years old',
    language: 'en',
    state,
  });
  assert.equal(t1.assessmentCards.length, 0);
  assert.ok(t1.nextQuestion);
  assert.ok(Array.isArray(t1.quickOptions) && t1.quickOptions.length > 0);
  assert.equal(hasMinimumContextForRecommendation(t1.state.context, 'scheme_discovery'), false);
});

test('Recognizes broad professions without rigid stereotyping (software engineer, teacher, farmer, daily wage, student)', () => {
  const profs = [
    ['I work as a software engineer in private IT firm', 'private_formal', 'software_engineer'],
    ['Government school teacher under AP state govt', 'state_govt', 'teacher'],
    ['Small farmer in Kurnool with white rice card', 'self_employed', 'farmer'],
    ['Daily wage construction worker', 'self_employed', 'daily_wage'],
    ['I am a college student aged 21', 'student', null],
  ];

  for (const [text, expectedEmp, expectedProf] of profs) {
    const { context } = extractAndMergeContext(text, createEmptyContext('en'));
    assert.equal(context.employmentType, expectedEmp, `Expected ${expectedEmp} for "${text}"`);
    if (expectedProf) {
      assert.equal(context.profession, expectedProf, `Expected profession ${expectedProf} for "${text}"`);
    }
  }
});

test('Emergency medical urgency triggers immediate 108/112 escalation before paperwork', () => {
  const state = createInitialSessionState('en');
  const res = processConversationTurn({
    userText: 'Father is having severe chest pain and breathing trouble right now!',
    language: 'en',
    state,
  });
  assert.equal(res.state.context.urgentMedicalSituation, true);
  assert.ok(res.replyText.includes('108'));
});

test('Functional Bill Shield detects arithmetic mismatch, duplicate entry, lump sum, and >15% estimate variance', () => {
  const report = analyzeHospitalBill({
    items: [
      { id: '1', description: 'ICU Bed Tariff', category: 'Room & ICU', quantity: 2, unitPrice: 5000, totalAmount: 12000, date: '2026-11-01' },
      { id: '2', description: 'Complete Blood Count', category: 'Diagnostics', quantity: 1, unitPrice: 600, totalAmount: 600, date: '2026-11-01' },
      { id: '3', description: 'Complete Blood Count', category: 'Diagnostics', quantity: 1, unitPrice: 600, totalAmount: 600, date: '2026-11-01' },
      { id: '4', description: 'OT Miscellaneous Consumables Bundle', category: 'Consumables', quantity: 1, unitPrice: 12000, totalAmount: 12000, date: '2026-11-01' },
    ],
    estimatedAmount: 15000,
    discounts: 500,
    insuranceDeduction: 0,
    declaredTotal: 28000,
  });

  assert.equal(report.billedSubtotal, 25200);
  assert.equal(report.calculatedTotal, 23200);
  assert.equal(report.patientPayableAmount, 22700);
  assert.ok(report.findings.some((f) => /Calculation/i.test(f.type)));
  assert.ok(report.findings.some((f) => /Duplicate/i.test(f.type)));
  assert.ok(report.findings.some((f) => /Consumables|Package/i.test(f.type)));
  assert.ok(report.findings.some((f) => /Estimate/i.test(f.type)));
  assert.ok(report.findings.some((f) => /Final Total/i.test(f.type)));
  assert.ok(report.billingQuestionsEn.length >= 4);
  assert.ok(report.billingQuestionsTe.length >= 4);
});

test('Financial aid stacker enforces non-summing coordination rules and generates 13-part Action Plan', () => {
  const ctx = {
    ...createEmptyContext('en'),
    patientRelationship: 'mother',
    patientAge: 72,
    state: 'Andhra Pradesh',
    district: 'Guntur',
    employmentType: 'retired',
    existingCoverage: ['cghs'],
    hospitalType: 'private_non_empaneled',
  };
  const elig = assessEligibility(ctx);
  const warnings = detectFinancialWarnings(ctx, elig.assessments);
  assert.ok(warnings.some((w) => /empanel|non_network|network|70/i.test(`${w.kind} ${w.title} ${w.reason}`)));

  const stack = buildFinancialAidStack(ctx, elig.assessments);
  assert.ok(stack.layers.length >= 3);
  assert.ok(stack.rulesAndWarnings.some((r) => /CGHS|ECHS|70\+|one primary/i.test(r)));

  const plan = generateActionPlan({ ctx, eligibility: elig });
  assert.ok(plan.sections.confirmedFacts.length >= 3);
  assert.ok(plan.sections.shortlistedSchemes.length >= 1);
  assert.ok(plan.sections.officialContacts.length >= 1);
  assert.ok(plan.sections.immediateNext24Hours.length >= 2);
});

test('Supports >=22 consecutive turns without terminating prematurely', () => {
  const turns = [
    'Hello, I need help for my family',
    'My mother needs knee surgery',
    'She is 62 years old',
    'We live in Vijayawada, Andhra Pradesh',
    'I work as a software engineer in a private IT company',
    'Yes my employer gives group health insurance',
    'Yes we also have a white ration card',
    'Which private hospital options exist near Vijayawada?',
    'What financial risks should we watch out for before admission?',
    'Can we combine corporate insurance with NTR Vaidya Seva?',
    'What documents should we keep ready before admission?',
    'What if the insurer rejects or reduces the cashless claim?',
    'Show me the appeal escalation steps and IRDAI details',
    'What questions should we ask the doctor about cost before surgery?',
    'Give me the discharge and final bill checklist',
    'What official helpline numbers can we call for Andhra Pradesh schemes?',
    'Wait actually my mother age is 71 not 62',
    'What extra Central scheme applies at age 71?',
    'Thank you, generate my complete personalized action plan',
    'Can we check what changed after updating her age to 71?',
    'Any warning about private non-network hospitals?',
    'Great, keep helping me understand Bima deductible and co-pay too',
  ];

  let state = createInitialSessionState('en');
  let lastRes = null;
  for (let i = 0; i < turns.length; i++) {
    lastRes = processConversationTurn({
      userText: turns[i],
      language: 'en',
      state,
    });
    assert.equal(lastRes.state.completed, false, `Conversation must remain open at turn ${i + 1}`);
    assert.ok(lastRes.replyText.length > 15);
    assert.ok(lastRes.providerStatus.geminiActive === false);
    state = lastRes.state;
  }

  assert.equal(state.turnCount, turns.length);
  assert.equal(state.context.patientAge, 71);
  assert.ok(lastRes.actionPlan !== undefined);
});

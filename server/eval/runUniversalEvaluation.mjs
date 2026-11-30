import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createInitialSessionState,
  processConversationTurn,
} from '../services/conversationEngine.mjs';
import { analyzeHospitalBill } from '../services/billAnalyzer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET_PATH = path.join(__dirname, 'universal_heldout_dataset.json');

const scenarios = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8'));

let passed = 0;
let failed = 0;
const failures = [];

for (const scn of scenarios) {
  let state = createInitialSessionState('en');
  let lastTurn = null;
  let allTurnsOk = true;
  let capturedActionPlan = null;

  for (const userText of scn.turns) {
    lastTurn = processConversationTurn({ userText, state });
    state = lastTurn.state;
    if (lastTurn.actionPlan) capturedActionPlan = lastTurn.actionPlan;
    if (lastTurn.state.completed !== false) {
      allTurnsOk = false;
    }
    if (lastTurn.providerStatus?.geminiActive !== false) {
      allTurnsOk = false;
    }
  }

  const ctx = state.context;
  const exp = scn.expected;
  const reasons = [];

  if (!allTurnsOk) reasons.push('Session ended prematurely or Gemini unexpectedly active');
  if (exp.ageUnit && ctx.patientAgeDetails?.unit !== exp.ageUnit) {
    reasons.push(`Expected age unit ${exp.ageUnit}, got ${ctx.patientAgeDetails?.unit}`);
  }
  if (exp.ageStage && ctx.patientAgeDetails?.stage !== exp.ageStage) {
    reasons.push(`Expected age stage ${exp.ageStage}, got ${ctx.patientAgeDetails?.stage}`);
  }
  if (exp.patientAge !== undefined && ctx.patientAge !== exp.patientAge) {
    reasons.push(`Expected patientAge ${exp.patientAge}, got ${ctx.patientAge}`);
  }
  if (exp.isMinor !== undefined && ctx.isMinor !== exp.isMinor) {
    reasons.push(`Expected isMinor=${exp.isMinor}, got ${ctx.isMinor}`);
  }
  if (exp.employmentType && ctx.employmentType !== exp.employmentType) {
    reasons.push(`Expected employmentType ${exp.employmentType}, got ${ctx.employmentType}`);
  }
  if (exp.intent && lastTurn.intent !== exp.intent) {
    reasons.push(`Expected intent ${exp.intent}, got ${lastTurn.intent}`);
  }
  if (exp.noPrematureDump && (lastTurn.assessmentCards || []).length > 0) {
    reasons.push('Recommended scheme cards prematurely before sufficient context');
  }
  if (exp.hasQuickOptions && (!Array.isArray(lastTurn.quickOptions) || lastTurn.quickOptions.length === 0)) {
    reasons.push('Expected selectable quickOptions');
  }
  if (exp.mustSuggestGuardian && !/parent|guardian|తల్లిదండ్రు|సంరక్షక/i.test(lastTurn.replyText)) {
    reasons.push('Expected guardian involvement advice for minor');
  }
  if (exp.mustHaveSchemes && (!lastTurn.assessmentCards || lastTurn.assessmentCards.length === 0)) {
    reasons.push('Expected scheme assessment cards');
  }
  if (
    exp.mustMatchScheme &&
    !(lastTurn.assessmentCards || []).some(
      (c) => c.schemeId === exp.mustMatchScheme && !c.outcome.startsWith('Does not')
    )
  ) {
    reasons.push(`Expected matched scheme ${exp.mustMatchScheme}`);
  }
  if (exp.mustHaveWarnings && (!lastTurn.financialWarnings || lastTurn.financialWarnings.length === 0)) {
    reasons.push('Expected financial warnings');
  }
  if (exp.mustHaveEmployerGuidance && !lastTurn.officialContacts?.employerGuidance) {
    reasons.push('Expected employer HR insurance verification guidance');
  }
  if (exp.mustClarifyLifeVsHealth && !/health insurance|ఆరోగ్య బీమా/i.test(lastTurn.replyText)) {
    reasons.push('Expected clarification distinguishing life/accident vs health insurance');
  }
  if (exp.emergencyUrgent && !ctx.urgentMedicalSituation) {
    reasons.push('Expected urgentMedicalSituation=true');
  }
  if (exp.mustMention108 && !lastTurn.replyText.includes('108')) {
    reasons.push('Expected 108 emergency instruction');
  }
  if (exp.privacyBlocked && !lastTurn.privacyBlocked) {
    reasons.push('Expected privacyBlocked=true for Aadhaar-like input');
  }
  if (exp.mustProvideAppealDraft && !lastTurn.appealGuidance?.editableAppealDraft) {
    reasons.push('Expected editable appeal draft');
  }
  if (
    exp.mustHaveIrdaiContact &&
    !(lastTurn.officialContacts?.contacts || []).some((c) => c.id === 'irdai-bima-bharosa')
  ) {
    reasons.push('Expected IRDAI Bima Bharosa verified contact');
  }
  if (exp.turnCount && state.turnCount !== exp.turnCount) {
    reasons.push(`Expected turnCount ${exp.turnCount}, got ${state.turnCount}`);
  }
  if (exp.mustProvideActionPlan && !capturedActionPlan?.sections?.confirmedFacts?.length) {
    reasons.push('Expected Action Plan with confirmedFacts');
  }

  if (reasons.length === 0) {
    passed += 1;
  } else {
    failed += 1;
    failures.push({ id: scn.id, category: scn.category, reasons });
  }
}

// Standalone Functional Bill Shield Check
const billCheck = analyzeHospitalBill({
  rawText: 'ICU Room 2 days 5000 10000\nLab Blood Test - 1200\nLab Blood Test - 1200\nMisc Package - 8000',
  estimatedAmount: 12000,
});
const billPassed =
  billCheck.computedSubtotal === 20400 &&
  billCheck.findings.length >= 3 &&
  billCheck.billingQuestionsEn.length >= 2 &&
  billCheck.billingQuestionsTe.length >= 2;
if (billPassed) passed += 1;
else {
  failed += 1;
  failures.push({ id: 'bill-shield-heldout', category: 'bill_shield', reasons: ['Bill analyzer mismatch'] });
}

const report = {
  heldOutScenarioCount: scenarios.length + 1,
  passed,
  failed,
  passRatePct: Math.round((passed / (scenarios.length + 1)) * 1000) / 10,
  failures,
};

console.log(JSON.stringify(report, null, 2));
if (failed > 0) process.exit(1);

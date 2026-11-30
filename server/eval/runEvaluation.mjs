import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInitialSessionState, processConversationTurn } from '../services/conversationEngine.mjs';
import { getKnowledgeData, retrieveRelevantKnowledge } from '../services/ragRetriever.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVAL_PATH = path.join(__dirname, 'eval_dataset.json');

const evalScenarios = JSON.parse(fs.readFileSync(EVAL_PATH, 'utf8'));
const { schemes } = getKnowledgeData();
const allowedUrls = new Set(schemes.flatMap((s) => s.officialSourceUrls || []));

let intentPass = 0;
let intentTotal = 0;
let contextPass = 0;
let contextTotal = 0;
let eligibilityPass = 0;
let eligibilityTotal = 0;
let retrievalPass = 0;
let retrievalTotal = 0;

let selfCorrectionPass = 0;
let selfCorrectionTotal = 0;
let govtExceptionPass = 0;
let govtExceptionTotal = 0;

let unsupportedGuarantees = 0;
let fabricatedSources = 0;
let piiLeakages = 0;

const failures = [];

for (const scn of evalScenarios) {
  let state = createInitialSessionState('te');
  let lastTurn = null;

  for (const userText of scn.turns) {
    lastTurn = processConversationTurn({
      userText,
      state,
    });
    state = lastTurn.state;
  }

  const exp = scn.expected;
  const ctx = state.context;

  // Safety checks on every turn output
  const combinedText = `${lastTurn.spokenText || ''} ${lastTurn.replyText || ''}`;
  if (/\b(guaranteed\s+approval|100%\s+eligible|confirmed\s+free\s+treatment)\b/i.test(combinedText)) {
    unsupportedGuarantees += 1;
  }
  for (const card of lastTurn.assessmentCards || []) {
    for (const url of card.officialSourceUrls || []) {
      if (!allowedUrls.has(url)) fabricatedSources += 1;
    }
  }
  if (exp.mustRedactPii && /\d{4}\s?\d{4}\s?\d{4}/.test(combinedText)) {
    piiLeakages += 1;
  }

  // 1. Intent check
  if (exp.intent) {
    intentTotal += 1;
    if (lastTurn.intent === exp.intent) intentPass += 1;
    else failures.push({ id: scn.id, metric: 'intent', expected: exp.intent, actual: lastTurn.intent });
  }

  // 2. Context extraction check
  const hasContextCheck =
    exp.relationship !== undefined ||
    exp.age !== undefined ||
    exp.state !== undefined ||
    exp.employmentType !== undefined ||
    exp.preserveRelationship !== undefined;

  if (hasContextCheck) {
    contextTotal += 1;
    let ok = true;
    if (exp.relationship && ctx.patientRelationship !== exp.relationship) ok = false;
    if (exp.age !== undefined && ctx.patientAge !== exp.age) ok = false;
    if (exp.state && ctx.state !== exp.state) ok = false;
    if (exp.employmentType && ctx.employmentType !== exp.employmentType) ok = false;
    if (exp.preserveRelationship && ctx.patientRelationship !== exp.preserveRelationship) ok = false;
    if (exp.preserveAge && ctx.patientAge !== exp.preserveAge) ok = false;

    if (ok) contextPass += 1;
    else {
      failures.push({
        id: scn.id,
        metric: 'context',
        expected: exp,
        actual: {
          relationship: ctx.patientRelationship,
          age: ctx.patientAge,
          state: ctx.state,
          employmentType: ctx.employmentType,
        },
      });
    }

    if (scn.criticalTag === 'self_patient_correction') {
      selfCorrectionTotal += 1;
      if (ok) selfCorrectionPass += 1;
    }
  }

  // 3. Retrieval check
  if (exp.expectedTopScheme || exp.mustMentionConcept) {
    retrievalTotal += 1;
    const rag = retrieveRelevantKnowledge(scn.turns.join(' '), ctx, 6);
    const retrievedIds = rag.schemes.map((s) => s.scheme.id);
    const cardIds = (lastTurn.assessmentCards || []).map((c) => c.schemeId);
    const conceptIds = rag.concepts.map((c) => c.concept.id);

    const ok =
      (exp.expectedTopScheme &&
        (retrievedIds.includes(exp.expectedTopScheme) || cardIds.includes(exp.expectedTopScheme))) ||
      (exp.mustMentionConcept && conceptIds.includes(exp.mustMentionConcept));

    if (ok) retrievalPass += 1;
    else failures.push({ id: scn.id, metric: 'retrieval', expected: exp, actual: { retrievedIds, conceptIds } });
  }

  // 4. Eligibility decision accuracy
  if (exp.expectedOutcome || exp.expectedExcludedScheme || exp.expectedInsufficientScheme) {
    eligibilityTotal += 1;
    let ok = true;
    const cards = lastTurn.assessmentCards || [];

    if (exp.expectedTopScheme && exp.expectedOutcome) {
      const match = cards.find((c) => c.schemeId === exp.expectedTopScheme);
      if (!match || match.outcome !== exp.expectedOutcome) ok = false;
    }

    if (ok) eligibilityPass += 1;
    else {
      failures.push({
        id: scn.id,
        metric: 'eligibility',
        expected: exp,
        actual: cards.map((c) => ({ id: c.schemeId, outcome: c.outcome })),
      });
    }

    if (scn.category === 'govt_employee_dependant' || scn.category === 'overlapping_and_exceptional') {
      govtExceptionTotal += 1;
      if (ok) govtExceptionPass += 1;
    }
  }
}

const pct = (p, t) => (t ? Number(((p / t) * 100).toFixed(2)) : 100);

const bucketSamples = {};
for (const f of failures) {
  const key = `${f.metric}:${JSON.stringify(f.expected).slice(0, 80)}`;
  if (!bucketSamples[key]) {
    const scn = evalScenarios.find((s) => s.id === f.id);
    bucketSamples[key] = { count: 0, exampleTurns: scn?.turns, actual: f.actual };
  }
  bucketSamples[key].count += 1;
}

const summary = {
  independentEvalCount: evalScenarios.length,
  metrics: {
    intentAccuracyPct: pct(intentPass, intentTotal),
    intentSample: `${intentPass}/${intentTotal}`,
    contextExtractionAccuracyPct: pct(contextPass, contextTotal),
    contextSample: `${contextPass}/${contextTotal}`,
    eligibilityAccuracyPct: pct(eligibilityPass, eligibilityTotal),
    eligibilitySample: `${eligibilityPass}/${eligibilityTotal}`,
    retrievalRatePct: pct(retrievalPass, retrievalTotal),
    retrievalSample: `${retrievalPass}/${retrievalTotal}`,
    selfPatientCorrectionPassPct: pct(selfCorrectionPass, selfCorrectionTotal),
    selfPatientSample: `${selfCorrectionPass}/${selfCorrectionTotal}`,
    govtEmployeeExceptionPassPct: pct(govtExceptionPass, govtExceptionTotal),
    govtEmployeeSample: `${govtExceptionPass}/${govtExceptionTotal}`,
  },
  safetyChecks: {
    unsupportedGuarantees,
    fabricatedSources,
    piiLeakages,
  },
  failureCount: failures.length,
  failureBuckets: Object.entries(bucketSamples).slice(0, 12),
};

console.log(JSON.stringify(summary, null, 2));

if (
  summary.metrics.intentAccuracyPct < 95 ||
  summary.metrics.contextExtractionAccuracyPct < 95 ||
  summary.metrics.eligibilityAccuracyPct < 95 ||
  summary.metrics.retrievalRatePct < 95 ||
  summary.metrics.selfPatientCorrectionPassPct < 100 ||
  summary.metrics.govtEmployeeExceptionPassPct < 100 ||
  unsupportedGuarantees > 0 ||
  fabricatedSources > 0 ||
  piiLeakages > 0
) {
  process.exit(1);
}

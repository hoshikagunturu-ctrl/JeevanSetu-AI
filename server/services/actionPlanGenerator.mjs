import { OUTCOMES } from './eligibilityEngine.mjs';
import { detectFinancialWarnings } from './financialWarnings.mjs';
import { buildFinancialAidStack } from './aidStacker.mjs';
import {
  navigateHospitals,
  selectRelevantContacts,
} from './assistanceWorkflows.mjs';

/**
 * Generates the 13-Section Personalized Healthcare Assistance Action Plan.
 * Clearly separates confirmed facts, context assumptions, and unresolved questions.
 */
export function generateActionPlan({ ctx, eligibility, billSummary = null }) {
  const assessments = eligibility?.assessments || [];
  const relevantSchemes = assessments.filter(
    (a) => a.outcome !== OUTCOMES.DOES_NOT_MEET
  ).slice(0, 4);

  const warnings = detectFinancialWarnings(ctx, assessments);
  const stacker = buildFinancialAidStack(ctx, assessments);
  const { contacts, employerGuidance } = selectRelevantContacts(ctx, assessments);
  const hospitalNav = navigateHospitals(ctx);

  const confirmedFacts = [];
  if (ctx.patientRelationship) confirmedFacts.push(`Patient relationship: ${ctx.patientRelationship}`);
  if (ctx.patientAgeDetails?.displayLabel) {
    confirmedFacts.push(`Patient age: ${ctx.patientAgeDetails.displayLabel}`);
  } else if (ctx.patientAge !== null) {
    confirmedFacts.push(`Patient age: ${ctx.patientAge} years`);
  }
  if (ctx.isMinor) confirmedFacts.push('Minor patient — parent/guardian involvement advised.');
  if (ctx.district || ctx.state) {
    confirmedFacts.push(`Location: ${[ctx.district, ctx.state].filter(Boolean).join(', ')}`);
  }
  if (ctx.professionLabel || ctx.employmentType) {
    confirmedFacts.push(
      `Profession / Employment: ${ctx.professionLabel || ctx.employmentType.replace(/_/g, ' ')}`
    );
  }
  if (ctx.rationCard) confirmedFacts.push(`Ration card: ${ctx.rationCard.replace(/_/g, ' ')}`);
  if (ctx.existingCoverage.length > 0) {
    confirmedFacts.push(`Existing coverage disclosed: ${ctx.existingCoverage.join(', ')}`);
  }

  const assumptions = [
    'Preliminary scheme statuses assume documents (Rice/Ration card, Employee/PPO ID, Aadhaar e-KYC) are valid and up to date at official verification.',
    'Hospital empanelment and exact procedure coverage depend on current NHA / Dr. NTR Vaidya Seva / insurer network listings.',
  ];

  const unresolvedQuestions = [];
  for (const s of relevantSchemes) {
    for (const m of s.missingInformation || []) {
      if (!unresolvedQuestions.includes(m)) unresolvedQuestions.push(m);
    }
  }
  if (unresolvedQuestions.length === 0 && !ctx.hospitalType) {
    unresolvedQuestions.push('Confirm exact hospital empanelment status with the treating facility desk.');
  }

  const allDocs = Array.from(
    new Set(
      relevantSchemes.flatMap((s) => s.requiredDocuments || [])
    )
  ).slice(0, 8);

  const prioritizedNextActions = [];
  if (ctx.urgentMedicalSituation) {
    prioritizedNextActions.push('URGENT: Prioritize immediate emergency medical attention or call 108 / 112 right now.');
  }
  if (relevantSchemes[0]) {
    prioritizedNextActions.push(
      `1. Verify "${relevantSchemes[0].officialName}" eligibility at the hospital Aarogya Mitra / Ayushman Mitra / scheme desk or official helpline.`
    );
  }
  if (employerGuidance) {
    prioritizedNextActions.push(
      '2. Check your company HR/benefits portal to confirm corporate health coverage, parent inclusion, and TPA e-card.'
    );
  }
  prioritizedNextActions.push(
    `${prioritizedNextActions.length + 1}. Request a written itemized hospital estimate and cashless pre-authorisation before planned procedures.`
  );
  if (allDocs.length > 0) {
    prioritizedNextActions.push(
      `${prioritizedNextActions.length + 1}. Keep your document checklist ready (without sharing Aadhaar/bank IDs on untrusted websites).`
    );
  }

  return {
    title: 'Personalized Healthcare Financial & Administrative Action Plan',
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Preliminary administrative & financial assistance plan only — not medical advice or official government/insurer approval.',
    sections: {
      userSummary:
        confirmedFacts.length > 0
          ? confirmedFacts.join(' · ')
          : 'Initial intake — share age, location, and employment details for more tailored guidance.',
      confirmedFacts,
      assumptions,
      unresolvedQuestions,
      shortlistedSchemes: relevantSchemes.map((s) => ({
        schemeId: s.schemeId,
        officialName: s.officialName,
        teluguName: s.teluguName,
        outcome: s.outcome,
        coverageLimits: s.coverageLimits,
        whyApplies: s.whyApplies,
        nextAction: s.nextAction,
        satisfiedConditions: s.satisfiedConditions,
        officialSourceUrls: s.officialSourceUrls,
        lastVerifiedDate: s.lastVerifiedDate,
      })),
      employerAndFamilyInsurance: {
        existingCoverage: ctx.existingCoverage,
        employerGuidance,
      },
      financialStackOrder: stacker.layers.map(
        (l) => `Priority ${l.priority} (${l.category}): ${l.title} — ${l.nextStep}`
      ),
      financialWarnings: warnings.map((w) => ({
        title: w.title,
        severity: w.severity,
        reason: w.reason,
        action: w.action,
      })),
      documentChecklist: allDocs,
      applicationProcedures: relevantSchemes.slice(0, 3).map((s) => ({
        scheme: s.officialName,
        procedure: s.nextAction,
      })),
      hospitalGuidance: {
        empanelmentNote: hospitalNav.empanelmentVerificationNote,
        hospitals: hospitalNav.hospitals,
        cashlessChecklist: hospitalNav.cashlessChecklist,
      },
      officialContacts: contacts.map((c) => ({
        name: c.organization || c.name,
        helplineNumbers: [c.phone, c.alternatePhone].filter(Boolean),
        officialUrl: c.website || c.officialUrl,
        officeHours: c.hours || c.officeHours,
      })),
      billReviewSummary: billSummary || {
        status: 'No hospital bill submitted yet — use Bill Shield (/bill-shield) to check line items, duplicates, or arithmetic.',
      },
      dischargeAndBillingQuestions: [
        'Request an itemized final bill with batch/serial dates before paying non-cashless balances.',
        'Ask the billing desk for written reconciliation if any pre-treatment estimate increased by >15%.',
      ],
      appealAndEscalationSteps: [
        '1. Obtain written denial clause from TPA/Insurer -> 2. Submit Insurer GRO appeal -> 3. Escalate via IRDAI Bima Bharosa (155255 / bimabharosa.irdai.gov.in).',
      ],
      immediateNext24Hours: prioritizedNextActions,
    },
  };
}

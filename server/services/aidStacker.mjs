import { OUTCOMES } from './eligibilityEngine.mjs';

/**
 * Financial Aid Stacker: Evaluates multi-source healthcare financing pathways
 * when a single scheme may not cover full costs, strictly obeying non-summing
 * and legal coexistence rules.
 */
export function buildFinancialAidStack(ctx, assessments = []) {
  const layers = [];
  const rulesAndWarnings = [];

  const potentiallyEligible = assessments.filter(
    (a) => a.outcome === OUTCOMES.POTENTIALLY_ELIGIBLE || a.outcome === OUTCOMES.OFFICIAL_VERIFICATION
  );

  // Layer 1: Primary Cashless Public / Employee / Private Health Cover
  if (ctx.existingCoverage.includes('employer') || ctx.existingCoverage.includes('private')) {
    layers.push({
      priority: 1,
      category: 'Existing Private / Employer Health Insurance',
      title: 'Primary Policy Pre-Authorisation or Reimbursement',
      coexistenceNote:
        ctx.patientAge !== null && ctx.patientAge >= 70
          ? 'Can coexist with AB PM-JAY Vay Vandana (70+) per official PIB guidelines, without blindly adding policy limits together.'
          : 'Check whether remaining uncovered bills or post-exhaustion expenses can be supported via public welfare desks if household criteria are met.',
      nextStep: 'Obtain cashless TPA pre-authorisation or keep original itemized bills for reimbursement.',
    });
  }

  if (potentiallyEligible.length > 0) {
    layers.push({
      priority: layers.length + 1,
      category: 'Verified Government Health Schemes',
      title: potentiallyEligible
        .slice(0, 3)
        .map((s) => s.officialName)
        .join(' / '),
      coexistenceNote:
        'Check scheme-specific network rules and avoid assuming two public schemes can be billed simultaneously for the same package.',
      nextStep: 'Verify beneficiary ID at the hospital Aarogya Mitra / Ayushman Mitra / EHS / CGHS desk.',
    });
  }

  // Specific coexistence / non-duplication rules
  if (
    ctx.patientAge !== null &&
    ctx.patientAge >= 70 &&
    (ctx.existingCoverage.includes('cghs') || ctx.existingCoverage.includes('echs'))
  ) {
    rulesAndWarnings.push(
      'Choice Rule: Seniors aged 70+ under CGHS or ECHS must choose between retaining CGHS/ECHS or switching to AB PM-JAY Vay Vandana — simultaneous benefits are not permitted.'
    );
  }
  if (
    ctx.patientAge !== null &&
    ctx.patientAge >= 70 &&
    (ctx.existingCoverage.includes('private') || ctx.existingCoverage.includes('esic'))
  ) {
    rulesAndWarnings.push(
      'Concurrent Eligibility: Seniors aged 70+ with private health insurance or ESIC remain eligible for AB PM-JAY Vay Vandana (subject to individual scheme package rules; do not add monetary caps together without insurer/NHA confirmation).'
    );
  }

  // Layer 2: Government Discretionary Relief Funds (CMRF / PMNRF / RAN)
  const reliefMatches = assessments.filter((a) =>
    ['ap-cmrf', 'pmnrf', 'mohfw-ran', 'mohfw-hmdg'].includes(a.schemeId) &&
    a.outcome !== OUTCOMES.DOES_NOT_MEET
  );
  if (reliefMatches.length > 0) {
    layers.push({
      priority: layers.length + 1,
      category: 'State & Central Discretionary Relief Funds',
      title: reliefMatches.map((r) => r.officialName).join(' / '),
      coexistenceNote:
        'CMRF and PMNRF require disclosing all other insurance/scheme grants applied for or received; meant for uncovered gaps, not duplicate profit.',
      nextStep: 'Prepare official hospital cost estimate and District Revenue Income Certificate before final settlement.',
    });
  }

  // Layer 3: Hospital Charitable Concessions & Medical Social Worker (MSW)
  layers.push({
    priority: layers.length + 1,
    category: 'Hospital Charitable & Social Welfare Desk',
    title: 'Hospital Medical Social Worker (MSW) / Trust Concessions',
    coexistenceNote:
      'Charitable trusts and teaching hospitals often evaluate fee waivers or instalment plans for documented hardship cases independent of insurance.',
    nextStep: 'Meet the hospital Medical Social Worker or Billing Superintendent with your itemized estimate.',
  });

  // Layer 4: Verified Patient-Support NGOs & Last-Resort Crowdfunding
  layers.push({
    priority: layers.length + 1,
    category: 'Verified Disease-Support NGOs & Optional Last-Resort Crowdfunding',
    title: 'Condition-Specific Charitable Foundations / Crowdfunding (Last Resort)',
    coexistenceNote:
      'Use only registered charitable foundations or verified platforms after exhausting public schemes, employer benefits, and hospital concessions; beware of middleman commissions.',
    nextStep: 'Request a formal hospital estimate on letterhead before approaching any charitable trust.',
  });

  return {
    layers,
    rulesAndWarnings,
    nonSummingPolicy:
      'Coverage limits from multiple schemes or policies are never added together automatically; coordination depends on official scheme & insurer rules.',
  };
}

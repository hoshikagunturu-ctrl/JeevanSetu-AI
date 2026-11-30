/**
 * Contextual Healthcare Financial & Administrative Warning System.
 * Distinguishes confirmed context facts from possible concerns and always
 * offers practical verification actions without causing unnecessary fear.
 */

export function detectFinancialWarnings(ctx, assessments = []) {
  const warnings = [];

  // 1. Unverified eligibility reminder whenever schemes are assessed
  if (assessments.length > 0) {
    warnings.push({
      id: 'warn-unverified-eligibility',
      severity: 'info',
      kind: 'Possible Concern',
      title: 'Preliminary Eligibility Requires Official Verification',
      teluguTitle: 'ప్రాథమిక అంచనాకు అధికారిక ధృవీకరణ అవసరం',
      reason:
        'Automated eligibility screening cannot confirm active card/database status or procedure-specific package approval.',
      action:
        'Verify beneficiary card & active status at the hospital Aarogya Mitra / Ayushman Mitra desk or official portal (104 / 14555) prior to billing settlement.',
    });
  }

  // 2. Missing pre-authorisation / unconfirmed hospital empanelment
  if (ctx.hospitalType === 'private_empaneled' || ctx.askedAboutEmpanelment) {
    warnings.push({
      id: 'warn-empanelment-preauth',
      severity: 'caution',
      kind: 'Possible Concern',
      title: 'Confirm Hospital Empanelment & Cashless Pre-Authorisation',
      teluguTitle: 'ఆసుపత్రి ఎంపానెల్‌మెంట్ & ప్రీ-ఆథరైజేషన్ తనిఖీ చేయండి',
      reason:
        'Private hospitals may be empaneled for some specialties or schemes while excluding others; missing pre-authorisation can force upfront cash payment.',
      action:
        'Ask the hospital insurance/TPA/Aarogya Mitra desk in writing before planned admission (or within 24 hours of emergency admission) whether your exact procedure & scheme are cashless-approved.',
    });
  }

  if (ctx.hospitalType === 'private_non_empaneled') {
    warnings.push({
      id: 'warn-non-network-oop',
      severity: 'high',
      kind: 'Confirmed Context Risk',
      title: 'High Out-of-Pocket Risk at Non-Network Private Hospital',
      teluguTitle: 'నాన్-నెట్‌వర్క్ ఆసుపత్రిలో అధిక ఖర్చు ప్రమాదం',
      reason:
        'Cashless schemes (NTR Vaidya Seva, PM-JAY, EHS cashless, ESIC) generally do not pay elective bills at non-empaneled hospitals; RAN/HMDG also exclude private hospitals.',
      action:
        'Check reimbursement eligibility (e.g., APIMA 1972 for regular AP govt employees, or private policy reimbursement) or consider transferring (once medically safe) to an empaneled/government tertiary centre.',
    });
  }

  // 3. Life / Accident Bima confusion
  if (ctx.bimaContext === 'life' || ctx.bimaContext === 'accident' || ctx.existingCoverage.includes('life_or_accident_only')) {
    warnings.push({
      id: 'warn-bima-mismatch',
      severity: 'high',
      kind: 'Confirmed Context Risk',
      title: 'Life or Accident Bima Does Not Cover Illness Hospitalization',
      teluguTitle: 'జీవిత / ప్రమాద బీమా సాధారణ ఆసుపత్రి ఖర్చులను చెల్లించదు',
      reason:
        'Policies such as LIC life cover, PMJJBY, or PMSBY accident cover do not reimburse routine surgery or illness hospitalization.',
      action:
        'Evaluate government health schemes (NTR Vaidya Seva, PM-JAY, Vay Vandana) or family health insurance immediately rather than relying on life/accident policies.',
    });
  }

  // 4. Private insurance waiting period / PED / co-pay risk
  if (ctx.existingCoverage.includes('private') || ctx.askedAboutClaimRejection) {
    warnings.push({
      id: 'warn-policy-clauses',
      severity: 'caution',
      kind: 'Possible Concern',
      title: 'Check Waiting Periods, PED Clauses & Non-Medical Exclusions',
      teluguTitle: 'వెయిటింగ్ పీరియడ్ & నాన్-మెడికల్ మినహాయింపులను గమనించండి',
      reason:
        'Private policies often enforce 30-day initial waits, up to 36-month Pre-Existing Disease (PED) waits, room-rent sub-limits, co-payments, or non-payable consumables deductions.',
      action:
        'Request the policy schedule and itemized hospital estimate; confirm room category limits and co-pay % with the TPA desk before admission.',
    });
  }

  // 5. Employer cover job-change / parent-coverage gap for software / private employees
  if (ctx.profession === 'software_engineer' || ctx.employmentType === 'private_formal') {
    warnings.push({
      id: 'warn-corporate-hr',
      severity: 'info',
      kind: 'Possible Concern',
      title: 'Verify Employer Group Cover Scope & Parental Inclusion',
      teluguTitle: 'కంపెనీ హెల్త్ ఇన్సూరెన్స్‌లో తల్లిదండ్రుల కవరేజ్‌ను HR ద్వారా తనిఖీ చేయండి',
      reason:
        'Not all private/IT employers include parents by default, and corporate cover terminates if employment ends.',
      action:
        'Check your company HR / benefits portal for dependant enrollment, TPA e-card, and sum-insured sub-limits.',
    });
  }

  // 6. Anti-fraud & unverified middleman safety warning (always relevant)
  warnings.push({
    id: 'warn-unofficial-payments',
    severity: 'info',
    kind: 'Safety Advisory',
    title: 'Never Pay Middlemen or Use Unverified Scheme Websites',
    teluguTitle: 'మధ్యవర్తులకు డబ్బు చెల్లించకండి — అధికారిక వెబ్‌సైట్‌లను మాత్రమే వాడండి',
    reason:
      'Government scheme enrollment (Ayushman Card, NTR Vaidya Seva, CMRF, PMNRF) does not require unofficial agent fees, and fake portals often harvest personal data.',
    action:
      'Use only official .gov.in / .nic.in portals, hospital Aarogya Mitra / Ayushman Mitra desks, or official helplines (104 / 14555).',
  });

  return warnings;
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTACTS_PATH = path.resolve(__dirname, '../knowledge/officialContacts.json');
const HOSPITALS_PATH = path.resolve(__dirname, '../knowledge/hospitals.json');

let cachedContacts = null;
let cachedHospitals = null;

export function getOfficialContacts() {
  if (!cachedContacts) {
    cachedContacts = JSON.parse(fs.readFileSync(CONTACTS_PATH, 'utf8'));
  }
  return cachedContacts;
}

export function getVerifiedHospitals() {
  if (!cachedHospitals) {
    cachedHospitals = JSON.parse(fs.readFileSync(HOSPITALS_PATH, 'utf8'));
  }
  return cachedHospitals;
}

export function selectRelevantContacts(ctx, assessments = [], intent = 'scheme_discovery') {
  const { contacts, lastVerifiedDate } = getOfficialContacts();
  const ids = new Set();

  if (ctx.urgentMedicalSituation || intent === 'urgent_emergency') {
    ids.add('emergency-108');
  }
  if (ctx.state === 'Andhra Pradesh' || !ctx.state) {
    ids.add('ap-ntr-vaidya-seva-104');
  }
  if (
    assessments.some((a) => a.schemeId.startsWith('ab-pmjay') && !a.outcome.startsWith('Does not')) ||
    (ctx.patientAge !== null && ctx.patientAge >= 70) ||
    ctx.healthCardType === 'pmjay' ||
    ctx.healthCardType === 'vaya_vandana' ||
    ctx.healthCardType === 'abha' ||
    ctx.healthCardType === 'unknown'
  ) {
    ids.add('pmjay-14555');
  }
  if (ctx.employmentType === 'central_govt' || ctx.existingCoverage.includes('cghs') || ctx.healthCardType === 'cghs') {
    ids.add('cghs-helpline');
  }
  if (ctx.employmentType === 'defence_ex_serviceman' || ctx.existingCoverage.includes('echs') || ctx.healthCardType === 'echs') {
    ids.add('echs-helpline');
  }
  if (ctx.employmentType === 'private_formal' || ctx.existingCoverage.includes('esic') || ctx.healthCardType === 'esic') {
    ids.add('esic-helpline');
  }
  if (
    intent === 'claim_rejection_or_procedure' ||
    ctx.askedAboutClaimRejection ||
    ctx.existingCoverage.includes('private') ||
    ctx.existingCoverage.includes('employer') ||
    ctx.healthCardType === 'private_insurance' ||
    ctx.healthCardType === 'employer_cover'
  ) {
    ids.add('irdai-bima-bharosa');
  }
  if (assessments.some((a) => a.schemeId === 'ap-cmrf' && !a.outcome.startsWith('Does not'))) {
    ids.add('ap-cmrf-office');
  }
  if (assessments.some((a) => a.schemeId === 'pmnrf' && !a.outcome.startsWith('Does not'))) {
    ids.add('pmnrf-office');
  }

  const matched = contacts.filter((c) => ids.has(c.id));
  const employerGuidance =
    ctx.profession === 'software_engineer' ||
    ctx.employmentType === 'private_formal' ||
    ctx.existingCoverage.includes('employer')
      ? {
          title: 'Employer HR & Group TPA Helpdesk (Self-Lookup)',
          steps: [
            'Open your company HR / benefits portal (e.g., Darwinbox, Workday, Zoho People, or HR Intranet) to find your group mediclaim TPA name and toll-free number.',
            'Download your digital TPA e-card and check whether parents/spouse are listed on the active policy schedule.',
            'Contact your HR Benefits / Payroll team if you need an employment confirmation letter for cashless pre-authorisation.',
          ],
        }
      : null;

  return {
    lastVerifiedDate,
    contacts: matched.length > 0 ? matched : contacts.slice(0, 3),
    employerGuidance,
  };
}

export function navigateHospitals(ctx) {
  const { hospitals, lastVerifiedDate } = getVerifiedHospitals();

  const sorted = [...hospitals].sort((a, b) => {
    const aMatch =
      ctx.district &&
      (a.district.toLowerCase().includes(ctx.district.toLowerCase()) ||
        a.city.toLowerCase().includes(ctx.district.toLowerCase()));
    const bMatch =
      ctx.district &&
      (b.district.toLowerCase().includes(ctx.district.toLowerCase()) ||
        b.city.toLowerCase().includes(ctx.district.toLowerCase()));
    if (aMatch && !bMatch) return -1;
    if (!aMatch && bMatch) return 1;
    return 0;
  });

  return {
    lastVerifiedDate,
    hospitals: sorted.slice(0, 4),
    empanelmentVerificationNote:
      'Private hospital empanelment changes periodically. Before admission, confirm active scheme/TPA acceptance directly on https://drntrvaidyaseva.ap.gov.in/ (104), https://hospitals.pmjay.gov.in/ (14555), or with the hospital Aarogya Mitra / Insurance Desk.',
    cashlessChecklist: [
      'Carry valid scheme/TPA health card and government photo ID to the hospital Aarogya Mitra / TPA counter.',
      'Request cashless pre-authorisation before planned admission (or within 24 hours for emergency admission).',
      'Ask for a written initial cost estimate and clarify non-medical consumables or room-rent differences.',
    ],
  };
}

export function buildAppealGuidance({
  insurerName = '[Insurer / TPA Name]',
  policyReference = '[Policy / Card Reference — Do Not Enter Sensitive IDs]',
  patientRelation = 'the patient',
  rejectionReason = 'unclear medical necessity / documentation gap',
}) {
  return {
    commonCauses: [
      'Incomplete discharge summary or missing treating doctor clinical justification letter.',
      'Pre-existing disease (PED) waiting period (capped at 36 months under IRDAI rules) or initial 30-day wait.',
      'Non-disclosure / misunderstanding (note: IRDAI 60-month moratorium protects continuous policies after 5 years except established fraud).',
      'Non-payable consumables or room-rent proportionate deductions.',
    ],
    missingDocChecklist: [
      'Written rejection / deduction letter citing the exact policy clause.',
      'Treating doctor’s signed justification letter explaining medical necessity and clinical history.',
      'Complete itemized hospital bill, diagnostic reports, and final discharge summary.',
      'Proof of continuous policy renewals (if PED / moratorium applies).',
    ],
    escalationPath: [
      'Step 1: Submit a written reconsideration request with doctor justification to the TPA & Insurer Grievance Redressal Officer (GRO).',
      'Step 2: If unresolved within 15 days, register a complaint on IRDAI Bima Bharosa (https://bimabharosa.irdai.gov.in/ | 155255 / 1800-4254-732 | complaints@irdai.gov.in).',
      'Step 3: Escalate to the Insurance Ombudsman if GRO/insurer resolution remains unsatisfactory.',
    ],
    editableAppealDraft: `Subject: Request for Claim Reconsideration — ${policyReference}\n\nTo,\nThe Grievance Redressal Officer (GRO),\n${insurerName}\n\nDear Sir/Madam,\n\nI am writing on behalf of ${patientRelation} regarding the recent hospitalization claim denial/deduction citing "${rejectionReason}".\n\nPlease find attached the treating doctor's clarifying clinical note, complete diagnostic reports, itemized hospital bill, and discharge summary demonstrating medical necessity.\n\nWe kindly request a review of this claim under the applicable policy terms and IRDAI policyholder protection guidelines, and ask for a written response with specific clause details if any amount remains disallowed.\n\nSincerely,\n[Family Member / Policyholder Name]\n[Contact Phone / Email]`,
  };
}

export function getDischargeChecklist() {
  return {
    title: 'Hospital Discharge & Settlement Checklist',
    teluguTitle: 'డిశ్చార్జ్ & తుది బిల్లు చెక్‌లిస్ట్',
    items: [
      'Signed Final Discharge Summary detailing diagnosis, procedures performed, and follow-up medicines.',
      'Complete Itemized Final Bill matching the initial estimate and daily room/ICU tariff.',
      'All Original Payment Receipts & Advance Adjustment Slips.',
      'Final TPA / Aarogya Mitra / EHS Cashless Approval Letter showing exact sanctioned vs. patient-payable split.',
      'Copies of lab, radiology, and surgical implant invoices/stickers (essential if filing reimbursement).',
      'Treating Doctor Essentiality Certificate (especially required for APIMA 1972 / CGHS reimbursement claims).',
    ],
  };
}

export function getAskDoctorPrep() {
  return {
    title: 'Ask-the-Doctor & Billing Desk Prep Questions',
    teluguTitle: 'డాక్టర్ & ఆసుపత్రి బిల్లింగ్ విభాగాన్ని అడగవలసిన ప్రశ్నలు',
    questions: [
      'What is the written estimated total cost including ICU/room days, surgeon fees, implants, and medicines?',
      'Is this hospital officially empaneled for our specific scheme or insurance TPA for this exact procedure?',
      'Which consumables, implants, or room upgrades fall outside the cashless package and will require out-of-pocket payment?',
      'Can the medical team issue a clinical estimate & necessity note today so we can initiate pre-authorisation / CMRF / employer approval without delay?',
    ],
  };
}

const HEALTH_CARD_PROFILES = {
  abha: {
    schemeId: 'ab-pmjay',
    title: 'ABHA (Ayushman Bharat Health Account) — Digital Health ID, NOT Cashless Insurance',
    teluguTitle: 'ABHA (ఆయుష్మాన్ భారత్ హెల్త్ అకౌంట్) — డిజిటల్ హెల్త్ ఐడి (ఇన్సూరెన్స్ కాదు)',
    coverageLimit: '₹0 automatic insurance balance (records identity ID only)',
    isCashlessInsurance: false,
    spokenEn:
      'Important: An ABHA card is a 14-digit digital health records ID under ABDM — by itself, it does NOT pay hospital bills or provide cashless insurance. You need a separate PM-JAY Ayushman Card, AP Dr. NTR Vaidya Seva card, employer cover, or health policy for cashless hospital treatment.',
    spokenTe:
      'ముఖ్య గమనిక: ABHA కార్డు అనేది కేవలం డిజిటల్ వైద్య రికార్డుల ID మాత్రమే — ఇది ఆసుపత్రి బిల్లులను క్యాష్‌లెస్‌గా చెల్లించే ఆరోగ్య బీమా కార్డు కాదు. క్యాష్‌లెస్ చికిత్స కోసం మీకు PM-JAY ఆయుష్మాన్ కార్డు, AP NTR వైద్య సేవ కార్డు, కంపెనీ ఇన్సూరెన్స్ లేదా వ్యక్తిగత హెల్త్ పాలసీ ఉండాలి.',
    whatItCovers: 'Links and stores digital prescriptions, lab reports, and discharge summaries across participating clinics/hospitals (ABDM ecosystem). It does not reimburse or guarantee free treatment by itself.',
    conditions: 'Open to any Indian resident; linking records is voluntary. Treatment cost coverage requires separate eligibility under PM-JAY (SECC / 70+ Vaya Vandana), state scheme, ESIC, or private policy.',
    verifySteps: 'Check at the hospital Ayushman Mitra / Aarogya Mitra desk whether your family also holds a PM-JAY or Dr. NTR Vaidya Seva e-card (do not share your 14-digit ABHA/Aadhaar number in chat).',
    hospitalUsage: 'Show ABHA ID only to share/link medical records. Show PM-JAY / NTR Vaidya Seva / TPA e-card at the cashless counter for treatment coverage.',
    documents: ['Government photo ID', 'Separate scheme card (PM-JAY / NTR Vaidya Seva / ESIC / TPA e-card) for billing'],
    refusalNextSteps: 'If you thought ABHA gave ₹5 lakh cover, verify PM-JAY (14555 / nha.gov.in) or AP Dr. NTR Vaidya Seva (104) or explore AP CMRF / PMNRF.',
    officialUrl: 'https://abdm.gov.in/',
    helpline: '1800-11-4477 (ABDM) · 14555 (PM-JAY Check) · 104 (AP Health)',
  },
  pmjay: {
    schemeId: 'ab-pmjay',
    title: 'Ayushman Bharat PM-JAY Health Card',
    teluguTitle: 'ఆయుష్మాన్ భారత్ PM-JAY హెల్త్ కార్డు',
    coverageLimit: 'Up to ₹5,00,000 per eligible family per year (cashless secondary & tertiary inpatient care)',
    isCashlessInsurance: true,
    spokenEn:
      'An Ayushman Bharat PM-JAY card provides up to ₹5 lakh per family per year for cashless secondary and tertiary hospitalization across empaneled public and private hospitals nationwide.',
    spokenTe:
      'ఆయుష్మాన్ భారత్ PM-JAY కార్డు ద్వారా అర్హులైన కుటుంబానికి ఏడాదికి రూ. 5 లక్షల వరకు దేశవ్యాప్తంగా ఎంపానెల్ అయిన ప్రభుత్వ మరియు ప్రైవేట్ ఆసుపత్రులలో క్యాష్‌లెస్ చికిత్స లభిస్తుంది.',
    whatItCovers: 'Inpatient hospitalization, surgery, ICU, pre-existing diseases from Day 1 (subject to NHA HBP package rules), diagnostics, and follow-up medicines included in the package.',
    conditions: 'Applicable only if family is verified in NHA PM-JAY / SECC / state-linked beneficiary roll (70+ seniors use dedicated Vaya Vandana top-up).',
    verifySteps: 'Verify active card status and empaneled hospital list at https://hospitals.pmjay.gov.in/ or call 14555 / Ayushman Mitra desk.',
    hospitalUsage: 'Visit the hospital Ayushman Mitra desk upon admission with card & Aadhaar e-KYC for cashless pre-authorisation.',
    documents: ['PM-JAY Ayushman Card', 'Government Photo ID / Aadhaar for hospital desk e-KYC', 'Clinical admission note'],
    refusalNextSteps: 'If an empaneled hospital refuses cashless care or demands extra deposit for a covered package, call 14555 immediately or file a PM-JAY grievance.',
    officialUrl: 'https://nha.gov.in/',
    helpline: '14555 / 14477 (24×7 Toll-Free)',
  },
  vaya_vandana: {
    schemeId: 'ab-pmjay-vaya-vandana',
    title: 'Ayushman Vaya Vandana Card (Senior Citizens 70+)',
    teluguTitle: 'ఆయుష్మాన్ వయ వందన కార్డు (70+ వృద్ధులు)',
    coverageLimit: '₹5,00,000 per year for 70+ citizens regardless of income',
    isCashlessInsurance: true,
    spokenEn:
      'The Ayushman Vaya Vandana card covers all Indian citizens aged 70 and above up to ₹5 lakh per year regardless of income, including pre-existing diseases from Day 1.',
    spokenTe:
      'ఆయుష్మాన్ వయ వందన కార్డు ద్వారా ఆదాయంతో సంబంధం లేకుండా 70 ఏళ్లు పైబడిన పౌరులందరికీ ఏడాదికి రూ. 5 లక్షల వరకు క్యాష్‌లెస్ చికిత్స లభిస్తుంది.',
    whatItCovers: 'Cashless inpatient hospitalization & surgery across PM-JAY empaneled hospitals, including Day-1 PED coverage. CGHS/ECHS/ESIC 70+ beneficiaries must choose one scheme rather than combining two public entitlements for the same episode.',
    conditions: 'Age 70+ verified on official ID/Aadhaar; note one-time choice rule if already holding CGHS/ECHS.',
    verifySteps: 'Confirm Vaya Vandana e-KYC activation and empaneled specialty hospitals via 14555 or https://hospitals.pmjay.gov.in/.',
    hospitalUsage: 'Present Vaya Vandana card at the Ayushman Mitra desk at admission for package pre-authorisation.',
    documents: ['Ayushman Vaya Vandana Card', 'Age 70+ Photo ID', 'Treating doctor admission advice'],
    refusalNextSteps: 'Verify package coverage and escalation options through 14555 or hospital Nodal Officer.',
    officialUrl: 'https://nha.gov.in/',
    helpline: '14555 (24×7 NHA Helpline)',
  },
  ntr_vaidya_seva: {
    schemeId: 'ap-ntr-vaidya-seva',
    title: 'Dr. NTR Vaidya Seva (Aarogyasri) Health Card — Andhra Pradesh',
    teluguTitle: 'డా. NTR వైద్య సేవ (ఆరోగ్యశ్రీ) హెల్త్ కార్డు',
    coverageLimit: 'Up to ₹25,00,000 (₹25 Lakh) annual family cover across listed procedures in Andhra Pradesh',
    isCashlessInsurance: true,
    spokenEn:
      'Dr. NTR Vaidya Seva provides eligible Andhra Pradesh families up to ₹25 lakh per year in cashless treatment across listed procedures at network hospitals, supported by on-site Aarogya Mitra helpdesks.',
    spokenTe:
      'డా. NTR వైద్య సేవ కార్డు ద్వారా అర్హులైన ఆంధ్రప్రదేశ్ కుటుంబాలకు నెట్‌వర్క్ ఆసుపత్రులలో ఏడాదికి రూ. 25 లక్షల వరకు ఉచిత క్యాష్‌లెస్ వైద్య సేవలు మరియు ఆరోగ్య మిత్ర సహాయం అందుబాటులో ఉంటాయి.',
    whatItCovers: 'Listed tertiary and secondary procedures, surgery, cardiac/oncology/trauma care, follow-up packages, and Aasara post-discharge support as per Trust norms.',
    conditions: 'Requires valid AP White/Rice ration card / eligible NTR Vaidya Seva family mapping (official verification at Aarogya Mitra desk / Sachivalayam).',
    verifySteps: 'Check network hospital & procedure availability at https://drntrvaidyaseva.ap.gov.in/ or call AP 104.',
    hospitalUsage: 'Report directly to the Aarogya Mitra kiosk at the network hospital with card/Rice Card before planned surgery or within emergency window.',
    documents: ['NTR Vaidya Seva Card / AP White Rice Card', 'Patient Photo ID', 'Doctor clinical reference'],
    refusalNextSteps: 'Speak with the hospital Aarogya Mitra first; if denied improperly or billed extra inside a covered package, call AP 104 Trust grievance.',
    officialUrl: 'https://drntrvaidyaseva.ap.gov.in/',
    helpline: '104 / 0863-2222802',
  },
  ap_ehs: {
    schemeId: 'ap-ehs',
    title: 'AP Employee Health Scheme (EHS) Card',
    teluguTitle: 'AP ప్రభుత్వ ఉద్యోగుల & పెన్షనర్ల ఆరోగ్య పథకం (EHS) కార్డు',
    coverageLimit: 'Cashless treatment as per AP EHS package slabs for state employees, pensioners & dependants',
    isCashlessInsurance: true,
    spokenEn:
      'An AP EHS card covers eligible Andhra Pradesh state government employees, pensioners, and registered dependant family members at EHS-empaneled hospitals.',
    spokenTe:
      'AP EHS కార్డు రాష్ట్ర ప్రభుత్వ ఉద్యోగులు, పెన్షనర్లు మరియు నమోదిత కుటుంబ సభ్యులకు EHS నెట్‌వర్క్ ఆసుపత్రులలో క్యాష్‌లెస్ చికిత్సను అందిస్తుంది.',
    whatItCovers: 'Inpatient hospitalization, defined follow-up therapies, and listed chronic outpatient services at EHS network centers.',
    conditions: 'Patient must be listed as active employee, pensioner, or eligible dependant on the EHS card (special rules apply if a dependant child exceeds age cutoff or marries).',
    verifySteps: 'Verify card active status and hospital acceptance on https://ehs.ap.gov.in/ or call 104.',
    hospitalUsage: 'Present the AP EHS card at the EHS/Aarogya Mitra hospital counter for cashless pre-authorisation; keep APIMA rules in mind for any non-network emergency reimbursement.',
    documents: ['AP EHS Health Card', 'Employee / Pensioner ID / PPO Copy', 'Treating Doctor Referral'],
    refusalNextSteps: 'If refused or non-network emergency occurs, preserve all itemized bills + Essentiality Certificate and contact AP EHS / DDO office & 104.',
    officialUrl: 'https://ehs.ap.gov.in/',
    helpline: '104 / AP EHS Portal Helpdesk',
  },
  cghs: {
    schemeId: 'cghs',
    title: 'CGHS (Central Government Health Scheme) Card',
    teluguTitle: 'CGHS (కేంద్ర ప్రభుత్వ ఆరోగ్య పథకం) కార్డు',
    coverageLimit: 'OPD Wellness Centres + CGHS-rate inpatient hospitalization for Central Govt staff/pensioners',
    isCashlessInsurance: true,
    spokenEn:
      'A CGHS card covers Central Government employees, pensioners, and eligible dependants for Wellness Centre OPD care and CGHS-empaneled hospital inpatient treatment.',
    spokenTe:
      'CGHS కార్డు కేంద్ర ప్రభుత్వ ఉద్యోగులు, పెన్షనర్లు మరియు అర్హులైన డిపెండెంట్లకు OPD మరియు CGHS నెట్‌వర్క్ ఆసుపత్రులలో చికిత్స సౌకర్యాన్ని ఇస్తుంది.',
    whatItCovers: 'CGHS Wellness Centre consultations/medicines plus cashless (for pensioners/referred cases) or CGHS-rate hospitalization at empaneled hospitals.',
    conditions: 'Dependant eligibility depends on family dependency & income limits (e.g., parents ₹9,000 + DR ceiling, son age/disability norms). Emergency non-empaneled reimbursement is capped at CGHS rates unless special relaxation applies.',
    verifySteps: 'Confirm beneficiary & dependant inclusion on https://cghs.gov.in/ or with your CGHS Wellness Centre Chief Medical Officer.',
    hospitalUsage: 'Obtain Wellness Centre referral for planned private empaneled admission, or present CGHS card directly in certified emergencies.',
    documents: ['Valid CGHS Plastic/Index Card', 'CGHS Wellness Centre Referral (planned)', 'Pensioner PPO / Service ID'],
    refusalNextSteps: 'Escalate billing excess above CGHS package rates to the CGHS Additional Director / Grievance Cell on cghs.gov.in.',
    officialUrl: 'https://cghs.gov.in/',
    helpline: '1800-208-8900 (CGHS Helpline)',
  },
  esic: {
    schemeId: 'esic',
    title: 'ESIC e-Pehchan Card',
    teluguTitle: 'ESIC కార్డు (ఉద్యోగుల రాష్ట్ర బీమా)',
    coverageLimit: 'Full medical & hospitalization care through ESIC / tied-up hospitals for insured workers & families',
    isCashlessInsurance: true,
    spokenEn:
      'An ESIC card covers eligible private/formal sector employees (typically within ESI wage ceiling) and their registered family members at ESIC dispensaries, hospitals, and tied-up centers.',
    spokenTe:
      'ESIC కార్డు అర్హులైన ప్రైవేట్ సంస్థ ఉద్యోగులు మరియు వారి కుటుంబ సభ్యులకు ESIC డిస్పెన్సరీలు, ఆసుపత్రులు మరియు అనుబంధ కేంద్రాలలో ఉచిత వైద్య సేవలను అందిస్తుంది.',
    whatItCovers: 'OPD, inpatient surgery, maternity benefits, sickness cash benefit, and Super-Specialty referrals via ESIC.',
    conditions: 'Active employer ESIC contributions and listed family members on e-Pehchan card.',
    verifySteps: 'Verify active contribution & dependant names via ESIC portal https://esic.gov.in/ or helpline 1800-11-2526.',
    hospitalUsage: 'Visit your mapped ESIC dispensary/hospital first to get cashless referral (Pehchan Form) for tied-up private super-specialty hospitals unless emergency.',
    documents: ['ESIC e-Pehchan Card', 'Employer Aadhaar-seeded ESIC record verification', 'Dispensary Referral Letter'],
    refusalNextSteps: 'If private tied-up care is denied without valid reason, contact local ESIC Branch Manager or call 1800-11-2526.',
    officialUrl: 'https://esic.gov.in/',
    helpline: '1800-11-2526 / 1800-11-3839',
  },
  echs: {
    schemeId: 'echs',
    title: 'ECHS (Ex-Servicemen Contributory Health Scheme) Card',
    teluguTitle: 'ECHS (మాజీ సైనికుల ఆరోగ్య పథకం) కార్డు',
    coverageLimit: 'Cashless healthcare at Armed Forces clinics & ECHS-empaneled hospitals without overall cap',
    isCashlessInsurance: true,
    spokenEn:
      'An ECHS Smart Card provides Ex-Servicemen pensioners and eligible dependants comprehensive care at ECHS Polyclinics and cashless referrals to ECHS-empaneled hospitals.',
    spokenTe:
      'ECHS స్మార్ట్ కార్డు మాజీ సైనికులు మరియు అర్హులైన కుటుంబ సభ్యులకు ECHS పాలీక్లినిక్‌లు మరియు అనుబంధ ఆసుపత్రులలో క్యాష్‌లెస్ చికిత్సను అందిస్తుంది.',
    whatItCovers: 'Polyclinic OPD, medicines, diagnostics, and referred cashless specialist hospitalization at empaneled hospitals.',
    conditions: 'Valid 64KB ECHS Smart Card and eligible dependant status (spouse, dependent children/parents meeting ECHS income/age rules).',
    verifySteps: 'Check card status and Regional Centre empanelled hospitals on https://echs.gov.in/.',
    hospitalUsage: 'Obtain ECHS Polyclinic online referral before planned private hospital admission; report emergency admissions within 48 hours.',
    documents: ['ECHS Smart Card', 'Polyclinic Referral Slip', 'PPO / Discharge Book copy if requested'],
    refusalNextSteps: 'Report any denial or overbilling above ECHS CGHS rates to the ECHS Officer-in-Charge Polyclinic / Regional Centre.',
    officialUrl: 'https://echs.gov.in/',
    helpline: '1800-114-115 (ECHS Toll-Free)',
  },
  employer_cover: {
    schemeId: null,
    title: 'Employer Group Health Insurance / TPA E-Card',
    teluguTitle: 'కంపెనీ గ్రూప్ హెల్త్ ఇన్సూరెన్స్ కార్డు (TPA)',
    coverageLimit: 'Determined by your company policy schedule (often ₹3L–₹10L floater)',
    isCashlessInsurance: true,
    spokenEn:
      'An employer TPA health e-card covers hospitalization up to your company policy sum insured at insurer network hospitals. Check your HR portal to verify parent coverage, room-rent sublimits, and co-pay clauses.',
    spokenTe:
      'కంపెనీ TPA హెల్త్ కార్డు నెట్‌వర్క్ ఆసుపత్రులలో మీ కంపెనీ పాలసీ పరిమితి ప్రకారం క్యాష్‌లెస్ చికిత్సను ఇస్తుంది. తల్లిదండ్రులు కవర్ అవుతున్నారా లేదా రూమ్ రెంట్/కో-పే ఉందో మీ HR పోర్టల్‌లో తనిఖీ చేయండి.',
    whatItCovers: 'Inpatient hospitalization, day-care procedures, ICU, and maternity/parents only if explicitly opted in your corporate policy.',
    conditions: 'Coverage remains active while employed (port before leaving job if needed) and depends on insurer TPA pre-authorisation.',
    verifySteps: 'Check active dependents, room-rent limit, and network hospital list inside your company HR benefits app or insurer TPA portal.',
    hospitalUsage: 'Submit TPA e-card + Employee Photo ID at the hospital Insurance/TPA desk 48 hours before planned admission or within 24 hours for emergencies.',
    documents: ['Digital Corporate TPA E-Card', 'Employee / Govt Photo ID', 'Treating doctor estimate'],
    refusalNextSteps: 'If cashless is reduced/denied, check HR benefits team & insurer GRO, or pay and reimburse using itemized bills; escalate unresolved issues to IRDAI 155255.',
    officialUrl: 'https://irdai.gov.in/',
    helpline: 'Company HR / TPA Desk · IRDAI 155255',
  },
  private_insurance: {
    schemeId: null,
    title: 'Private Retail / Family Floater Health Insurance Card',
    teluguTitle: 'వ్యక్తిగత / ఫ్యామిలీ ఫ్లోటర్ హెల్త్ ఇన్సూరెన్స్ కార్డు',
    coverageLimit: 'As per active policy sum insured (verify co-pay, deductibles & room rent)',
    isCashlessInsurance: true,
    spokenEn:
      'Your private mediclaim card offers cashless treatment at insurer network hospitals and reimbursement elsewhere, subject to waiting periods, PED rules (capped at 36 months under IRDAI), room-rent limits, and co-payment.',
    spokenTe:
      'మీ ప్రైవేట్ హెల్త్ ఇన్సూరెన్స్ కార్డు నెట్‌వర్క్ ఆసుపత్రులలో క్యాష్‌లెస్ మరియు ఇతర ఆసుపత్రులలో రీయింబర్స్‌మెంట్ ఇస్తుంది. వెయిటింగ్ పీరియడ్, రూమ్ రెంట్, మరియు కో-పేమెంట్ నియమాలను పాలసీ షెడ్యూల్‌లో చూడండి.',
    whatItCovers: 'Inpatient hospitalization and listed day-care surgery, minus non-medical consumables unless a consumables rider is active.',
    conditions: '30-day initial wait (non-accident), up to 36-month PED wait (protected by 60-month IRDAI moratorium), plus any deductible/co-pay.',
    verifySteps: 'Review active policy schedule / TPA app for hospital network eligibility and sum insured balance before admission.',
    hospitalUsage: 'Present policy card and ID at the hospital Insurance/TPA counter for pre-authorisation.',
    documents: ['Health Insurance Card / Policy Copy', 'Photo ID', 'Previous medical records if asked by TPA'],
    refusalNextSteps: 'Obtain written clause for any deduction, attach doctor justification for GRO appeal, and escalate via IRDAI Bima Bharosa (155255 / bimabharosa.irdai.gov.in).',
    officialUrl: 'https://irdai.gov.in/',
    helpline: 'Insurer TPA Helpline · IRDAI Bima Bharosa 155255',
  },
  unknown: {
    schemeId: null,
    title: 'Health Card Visual Identification & Coverage Guide',
    teluguTitle: 'మీ హెల్త్ కార్డు ఏ పథకానికి చెందినదో గుర్తించే మార్గదర్శి',
    coverageLimit: 'Depends on card issuer (Digital ID vs Cashless Insurance)',
    isCashlessInsurance: false,
    spokenEn:
      'Look at the logo printed at the top of your card without sharing any numbers: National Health Authority / Ayushman Bharat logo means PM-JAY (up to ₹5 lakh); Andhra Pradesh emblem / Dr. NTR Vaidya Seva means ₹25 lakh AP state cover; ABDM 14-digit Health ID means an ABHA digital records ID — NOT cashless insurance. You can take a safe photo or show the card to an Aarogya Mitra / Ayushman Mitra hospital counter or call 104 / 14555.',
    spokenTe:
      'కార్డు నంబర్లు ఎక్కడా పంచకుండా కార్డు పైభాగంలోని లోగోను చూడండి: National Health Authority / ఆయుష్మాన్ అని ఉంటే PM-JAY; ఆంధ్రప్రదేశ్ ప్రభుత్వ లోగో / NTR వైద్య సేవ అని ఉంటే రూ. 25 లక్షల రాష్ట్ర పథకం; ABHA 14-అంకెల హెల్త్ ID అయితే అది కేవలం డిజిటల్ రికార్డ్ కార్డు మాత్రమే, క్యాష్‌లెస్ బీమా కాదు. ఆసుపత్రి ఆరోగ్య మిత్ర కౌంటర్‌లో లేదా 104 / 14555 లో తనిఖీ చేయండి.',
    whatItCovers: 'Covers vary widely: PM-JAY & NTR Vaidya Seva cover cashless surgery/ICU; ABHA stores health records only; LIC / PMJJBY / PMSBY bima cards are life or accident cover, NOT hospital illness cover.',
    conditions: 'Only an active scheme/insurer card confirmed on the hospital desk or official portal provides cashless hospitalization.',
    verifySteps: 'Compare the card header logo against our Health Card tabs in /demos, or ask the Aarogya Mitra / Ayushman Mitra helpdesk inside any major hospital (never share OTPs or Aadhaar numbers online).',
    hospitalUsage: 'Carry the physical card plus photo ID to the Aarogya Mitra / Ayushman Mitra / Insurance desk before paying full cash deposits.',
    documents: ['Physical card / mobile e-card PDF', 'Photo ID', 'Ration Card / Employee ID if govt scheme'],
    refusalNextSteps: 'If unsure whether it is cashless insurance, call AP 104 or PM-JAY 14555 before committing to expensive procedures.',
    officialUrl: 'https://nha.gov.in/',
    helpline: '104 (AP Schemes) · 14555 (PM-JAY / ABHA Clarification) · 155255 (Private Bima)',
  },
};

export function getHealthCardIntelligenceProfile(cardType) {
  return HEALTH_CARD_PROFILES[cardType] || HEALTH_CARD_PROFILES.unknown;
}

export function getContextualSmartSuggestions(ctx, intent, lang = 'te') {
  const suggestions = [];
  const add = (id, label, teluguLabel, workflow, prompt) => {
    if (suggestions.length < 4 && !suggestions.some((s) => s.id === id)) {
      suggestions.push({ id, label, teluguLabel, workflow, prompt });
    }
  };

  if (intent === 'urgent_emergency') {
    add('call-108', 'Call 108 Emergency', '108 అత్యవసర సహాయం', 'contacts', 'Show emergency contacts');
    add('find-hosp', 'Find Nearest Tertiary Hospitals', 'ప్రభుత్వ ఆసుపత్రులు చూడండి', 'hospitals', 'Find covered hospitals');
    return suggestions;
  }

  if (intent === 'health_card_identification') {
    add('check-empanel', 'Does Hospital Accept This Card?', 'ఆసుపత్రిలో ఈ కార్డు చెల్లుతుందా?', 'hospitals', 'Does this hospital accept my health card?');
    add('card-refuse', 'What If Hospital Refuses Cashless?', 'క్యాష్‌లెస్ నిరాకరిస్తే ఏం చేయాలి?', 'appeal', 'What if hospital refuses cashless on my health card?');
    add('open-bill-shield', 'Open Bill Shield Analyzer', 'బిల్ షీల్డ్ తెరవండి', 'navigate:/bill-shield', '');
    add('contacts', 'Contact Official Card Helpline', 'అధికారిక హెల్ప్‌లైన్‌లు', 'contacts', 'Contact Official Assistance');
    return suggestions;
  }

  if (intent === 'bill_review_request') {
    add('open-bill-shield', 'Open Bill Shield Analyzer', 'బిల్ షీల్డ్ తెరవండి', 'navigate:/bill-shield', '');
  }
  if (intent === 'claim_rejection_or_procedure' || ctx.askedAboutClaimRejection) {
    add('appeal-help', 'Draft Claim Appeal', 'క్లెయిమ్ అప్పీల్ డ్రాఫ్ట్', 'appeal', 'Get Claim Rejection Help');
  }
  if (intent === 'discharge_prep') {
    add('discharge', 'View Discharge Checklist', 'డిశ్చార్జ్ చెక్‌లిస్ట్', 'discharge', 'View Discharge Checklist');
  }
  if (ctx.state || ctx.hospitalType || intent === 'hospital_empanelment') {
    add('find-hosp', 'Find Covered Hospitals', 'ఆసుపత్రుల వివరాలు', 'hospitals', 'Find Covered Hospitals');
  }
  if (ctx.existingCoverage.length > 0 || ctx.patientAge !== null) {
    add('action-plan', 'Generate My Healthcare Action Plan', 'నా యాక్షన్ ప్లాన్ తయారు చేయండి', 'action_plan', 'Generate My Healthcare Action Plan');
  }
  add('warnings', 'Review Financial Warning Signs', 'ఆర్థిక జాగ్రత్తలు చూడండి', 'warnings', 'Review Financial Warning Signs');
  add('contacts', 'Contact Official Assistance', 'అధికారిక హెల్ప్‌లైన్‌లు', 'contacts', 'Contact Official Assistance');
  add('doctor-prep', 'Prepare Hospital Questions', 'డాక్టర్‌ను అడిగే ప్రశ్నలు', 'doctor_prep', 'Prepare Hospital Questions');

  return suggestions.slice(0, 4).map((s) => ({
    ...s,
    displayLabel: lang === 'te' ? s.teluguLabel : s.label,
  }));
}

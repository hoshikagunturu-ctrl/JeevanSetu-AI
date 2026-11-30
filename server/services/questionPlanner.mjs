/**
 * Adaptive Voice Question Planner & Dynamic Quick Options Generator.
 * Never uses rigid age-only scripts or dumps premature recommendations when
 * foundational context is missing.
 */

const EMPLOYMENT_OPTIONS = [
  { id: 'emp-student', label: 'Student', teluguLabel: 'విద్యార్థి', value: 'I am a student' },
  { id: 'emp-private', label: 'Private Employee', teluguLabel: 'ప్రైవేట్ ఉద్యోగి', value: 'Private employee' },
  { id: 'emp-govt', label: 'Government Employee', teluguLabel: 'ప్రభుత్వ ఉద్యోగి', value: 'Government employee' },
  { id: 'emp-self', label: 'Self-employed', teluguLabel: 'స్వయం ఉపాధి / వ్యాపారం', value: 'Self-employed' },
  { id: 'emp-retired', label: 'Retired', teluguLabel: 'రిటైర్డ్ / పెన్షనర్', value: 'Retired pensioner' },
  { id: 'emp-unemployed', label: 'Not Employed', teluguLabel: 'ఉద్యోగం లేదు', value: 'Not employed' },
  { id: 'emp-other', label: 'Other', teluguLabel: 'ఇతర', value: 'Other employment' },
];

const YES_NO_OPTIONS = [
  { id: 'yn-yes', label: 'Yes', teluguLabel: 'అవును / ఉంది', value: 'Yes' },
  { id: 'yn-no', label: 'No', teluguLabel: 'లేదు', value: 'No' },
  { id: 'yn-unsure', label: 'Not Sure', teluguLabel: 'తెలియదు', value: 'Not sure' },
  { id: 'yn-skip', label: 'Skip', teluguLabel: 'దాటవేయండి', value: 'Skip' },
];

const RATION_OPTIONS = [
  { id: 'rc-white', label: 'White / Rice Card', teluguLabel: 'వైట్ / రైస్ కార్డు ఉంది', value: 'We have a white ration card' },
  { id: 'rc-aay', label: 'Antyodaya (AAY)', teluguLabel: 'అంత్యోదయ (AAY) కార్డు', value: 'We have an Antyodaya AAY card' },
  { id: 'rc-apl', label: 'Income > ₹5L / APL', teluguLabel: '₹5 లక్షల కంటే ఎక్కువ / APL', value: 'Annual income above 5 lakh' },
  { id: 'rc-skip', label: 'Not Sure / Skip', teluguLabel: 'తెలియదు', value: 'Not sure' },
];

const LOCATION_OPTIONS = [
  { id: 'loc-ap', label: 'Andhra Pradesh', teluguLabel: 'ఆంధ్రప్రదేశ్', value: 'Andhra Pradesh' },
  { id: 'loc-ts', label: 'Telangana', teluguLabel: 'తెలంగాణ', value: 'Telangana' },
  { id: 'loc-other', label: 'Other State', teluguLabel: 'ఇతర రాష్ట్రం', value: 'Other Indian State' },
];

const PARENT_EMPLOYMENT_OPTIONS = [
  { id: 'pemp-govt', label: 'Parents: Govt / Defence', teluguLabel: 'తల్లిదండ్రులు: ప్రభుత్వ / డిఫెన్స్', value: 'Parent works in Government' },
  { id: 'pemp-priv', label: 'Parents: Private / Company', teluguLabel: 'తల్లిదండ్రులు: ప్రైవేట్ ఉద్యోగం', value: 'Parent works in private company' },
  { id: 'pemp-self', label: 'Parents: Farmer / Business', teluguLabel: 'తల్లిదండ్రులు: రైతు / వ్యాపారం', value: 'Parent is farmer or self-employed' },
  { id: 'pemp-none', label: 'No Regular Job / Unsure', teluguLabel: 'రెగ్యులర్ ఉద్యోగం లేదు / తెలియదు', value: 'Parents not in regular job' },
];

export const HEALTH_CARD_OPTIONS = [
  { id: 'hc-pmjay', label: 'Ayushman Bharat / PM-JAY', teluguLabel: 'ఆయుష్మాన్ భారత్ (PM-JAY)', value: 'PM-JAY Ayushman card' },
  { id: 'hc-ntr', label: 'Dr. NTR Vaidya Seva', teluguLabel: 'డా. NTR వైద్య సేవ / ఆరోగ్యశ్రీ', value: 'Dr. NTR Vaidya Seva card' },
  { id: 'hc-ehs', label: 'AP EHS', teluguLabel: 'AP EHS (ఉద్యోగుల కార్డు)', value: 'AP EHS card' },
  { id: 'hc-cghs', label: 'CGHS', teluguLabel: 'CGHS కార్డు', value: 'CGHS card' },
  { id: 'hc-esic', label: 'ESIC', teluguLabel: 'ESIC కార్డు', value: 'ESIC card' },
  { id: 'hc-echs', label: 'ECHS', teluguLabel: 'ECHS (సైనిక కార్డు)', value: 'ECHS card' },
  { id: 'hc-abha', label: 'ABHA Health ID', teluguLabel: 'ABHA హెల్త్ ఐడి', value: 'ABHA card' },
  { id: 'hc-priv', label: 'Private Health Insurance', teluguLabel: 'ప్రైవేట్ హెల్త్ ఇన్సూరెన్స్', value: 'Private health insurance card' },
  { id: 'hc-emp', label: 'Employer Group Cover', teluguLabel: 'కంపెనీ హెల్త్ కార్డు', value: 'Employer corporate card' },
  { id: 'hc-unknown', label: 'Not Sure / Check Card', teluguLabel: 'తెలియదు / ఏ కార్డో గుర్తించండి', value: 'Not sure which health card' },
];

function buildPendingMeta(questionId, field, expectedType, prompt, quickOptions = []) {
  return {
    questionId,
    field,
    expectedType,
    prompt,
    quickOptions,
    acceptedOptions: quickOptions.map((o) => o.label),
  };
}

export function planNextFollowUp(ctx, lang = 'te') {
  const skipped = new Set(ctx.skippedFields || []);
  const stage = ctx.patientAgeDetails?.stage || null;

  // 0. Goal-first Health Card Identification when user starts with "I have a health card"
  if (ctx.healthCardGoal && !ctx.healthCardType && !skipped.has('healthCardType')) {
    return buildPendingMeta(
      'ask_health_card_type',
      'healthCardType',
      'health_card',
      lang === 'te'
        ? 'మీ కార్డుపై ఏ పథకం లేదా జారీ చేసిన సంస్థ పేరు ఉంది? (దయచేసి కార్డు నంబర్, ఆధార్ లేదా ABHA అంకెలు చెప్పకండి — పేరు మాత్రమే ఎంచుకోండి)'
        : 'Which scheme or issuing body is printed on your health card? Please do NOT enter Aadhaar, ABHA, or raw card numbers — just choose or name the card type.',
      HEALTH_CARD_OPTIONS
    );
  }

  // 1. Clarify ambiguous "Yes" to existing health coverage
  if (ctx.hasUnspecifiedCoverage && !skipped.has('existingCoverageType')) {
    return buildPendingMeta(
      'clarify_coverage_type',
      'existingCoverage',
      'coverage_yes_no',
      lang === 'te'
        ? 'మీరు ఆరోగ్య కవరేజీ ఉందని చెప్పారు — అది ప్రభుత్వ ఆరోగ్య కార్డు (NTR వైద్య సేవ / ఆయుష్మాన్), కంపెనీ ఇన్సూరెన్స్, CGHS/ECHS/ESIC, లేదా వ్యక్తిగత పాలసీనా?'
        : 'Since you have health coverage, which type is it — a government health card (NTR Vaidya Seva / PM-JAY), employer group cover, CGHS/ECHS/ESIC, or a personal policy?',
      [
        { id: 'cov-govt', label: 'Govt Health Card', teluguLabel: 'ప్రభుత్వ కార్డు', value: 'Government NTR Vaidya Seva or PM-JAY' },
        { id: 'cov-emp', label: 'Employer Policy', teluguLabel: 'కంపెనీ పాలసీ', value: 'Employer corporate insurance' },
        { id: 'cov-priv', label: 'Personal Policy', teluguLabel: 'వ్యక్తిగత పాలసీ', value: 'Private health insurance' },
        { id: 'cov-unsure', label: 'Not Sure', teluguLabel: 'తెలియదు', value: 'Not sure' },
      ]
    );
  }

  // 2. If patient age is completely unknown, ask age gently (days, months, or years)
  if (ctx.patientAge === null && !skipped.has('patientAge')) {
    return buildPendingMeta(
      'ask_patient_age',
      'patientAge',
      'age',
      lang === 'te'
        ? 'రోగి వయస్సు ఎంత? (రోజులు, నెలలు లేదా సంవత్సరాలలో చెప్పవచ్చు — ఇది ఏ పథకాలు వర్తిస్తాయో తెలుసుకోవడానికి సహాయపడుతుంది)'
        : "What is the patient's age (in days, months, or years)? This helps tailor coverage options accurately.",
      [
        { id: 'age-infant', label: 'Newborn / Child (<18)', teluguLabel: 'చిన్నారి / మైనర్ (<18)', value: 'Patient is a minor child' },
        { id: 'age-adult', label: 'Adult (18–59)', teluguLabel: 'పెద్దవారు (18–59)', value: 'Patient age is 35 years' },
        { id: 'age-senior', label: 'Senior (60–69)', teluguLabel: 'సీనియర్ (60–69)', value: 'Patient age is 65 years' },
        { id: 'age-70plus', label: '70+ Years', teluguLabel: '70+ సంవత్సరాలు', value: 'Patient age is 72 years' },
      ]
    );
  }

  // 3. Age-adaptive contextual questioning:
  if ((stage === 'newborn' || stage === 'child' || stage === 'adolescent') && !ctx.employmentType && !skipped.has('employmentType')) {
    return buildPendingMeta(
      'ask_minor_parent_employment',
      'employmentType',
      'parent_employment',
      lang === 'te'
        ? 'చిన్నారి చికిత్స కోసం తల్లిదండ్రుల ఉద్యోగం (ప్రైవేట్, ప్రభుత్వ లేదా స్వయం ఉపాధి) మరియు కుటుంబ ఆరోగ్య బీమా వివరాలు చెప్పగలరా? (మైనర్ల కోసం తల్లిదండ్రులు/సంరక్షకుల పర్యవేక్షణ అవసరం)'
        : 'For a newborn or minor, coverage usually flows through parents or guardians. What is the parent/guardian’s work status (Private, Government, Self-employed, or Not Employed)?',
      EMPLOYMENT_OPTIONS
    );
  }

  // Working/young adult employment status if neither profession nor employmentType is known
  if (
    (stage === 'young_adult' || stage === 'working_adult' || stage === 'middle_aged' || !stage) &&
    !ctx.employmentType &&
    !ctx.profession &&
    !skipped.has('employmentType')
  ) {
    return buildPendingMeta(
      'ask_employment_status',
      'employmentType',
      'employment',
      lang === 'te'
        ? 'రోగి లేదా కుటుంబంలో ప్రధాన సంపాదనదారు యొక్క వృత్తి లేదా ఉద్యోగ స్థితి ఏమిటి? (ఉదా: విద్యార్థి, సాఫ్ట్‌వేర్ ఉద్యోగి, ప్రైవేట్ ఉద్యోగి, ప్రభుత్వ ఉద్యోగి, రైతు, లేదా స్వయం ఉపాధి)'
        : 'Are you (or the patient) a student, employed (private or government), self-employed, farmer, or retired?',
      EMPLOYMENT_OPTIONS
    );
  }

  // Dynamic follow-up when patient is a Student -> check parents' employment & dependency pathways!
  if (
    (ctx.profession === 'student' || ctx.employmentType === 'student') &&
    !ctx.parentEmploymentAnswered &&
    !skipped.has('parentEmployment') &&
    ctx.employmentHolder !== 'parent'
  ) {
    return buildPendingMeta(
      'ask_student_parent_employment',
      'parentEmployment',
      'parent_employment',
      lang === 'te'
        ? 'విద్యార్థిగా ఉన్నందున ఆరోగ్య కవరేజీ సాధారణంగా తల్లిదండ్రుల ఉద్యోగం లేదా కుటుంబ పథకాల ద్వారా వస్తుంది. మీ తల్లిదండ్రులు ప్రభుత్వ ఉద్యోగులా, ప్రైవేట్ ఉద్యోగులా, రైతు/స్వయం ఉపాధి వృత్తిలో ఉన్నారా?'
        : 'As a student, healthcare coverage often depends on parents or household schemes. Do your parents work in government service, a private company, farming/self-employment, or another field?',
      PARENT_EMPLOYMENT_OPTIONS
    );
  }

  if ((stage === 'senior_citizen' || stage === 'elderly_80plus') && !ctx.employmentType && !skipped.has('employmentType')) {
    return buildPendingMeta(
      'ask_senior_employment',
      'employmentType',
      'employment',
      lang === 'te'
        ? 'వారు ప్రభుత్వ ఉద్యోగం నుండి రిటైర్ అయిన పెన్షనరా, మాజీ సైనికులా, లేదా ఇతర కుటుంబ సభ్యులపై ఆధారపడి ఉన్నారా?'
        : 'Is the senior citizen a retired State/Central Government pensioner, defence ex-serviceman, or supported by family/self-employed?',
      [
        { id: 'sen-ret-ap', label: 'Retired State Govt', teluguLabel: 'రిటైర్డ్ రాష్ట్ర ప్రభుత్వ', value: 'Retired AP state government pensioner' },
        { id: 'sen-ret-cen', label: 'Retired Central Govt', teluguLabel: 'రిటైర్డ్ కేంద్ర ప్రభుత్వ', value: 'Retired Central government pensioner' },
        { id: 'sen-echs', label: 'Ex-Serviceman', teluguLabel: 'మాజీ సైనికులు (ECHS)', value: 'Ex-serviceman military pensioner' },
        { id: 'sen-none', label: 'No Govt Pension', teluguLabel: 'ప్రభుత్వ పెన్షన్ లేదు', value: 'Self-employed' },
      ]
    );
  }

  // 4. Location
  if (!ctx.state && !skipped.has('state')) {
    return buildPendingMeta(
      'ask_location_state',
      'state',
      'location',
      lang === 'te'
        ? 'రోగి ఏ రాష్ట్రం మరియు జిల్లాలో నివసిస్తున్నారు? (రాష్ట్ర స్థాయి పథకాలు జిల్లా/రాష్ట్రంపై ఆధారపడతాయి)'
        : 'Which state and district does the patient reside in? State-specific programmes like Dr. NTR Vaidya Seva depend on residency.',
      LOCATION_OPTIONS
    );
  }

  // 5. Private / Software employee -> employer policy check
  if (
    (ctx.profession === 'software_engineer' || ctx.employmentType === 'private_formal') &&
    ctx.existingCoverage.length === 0 &&
    !ctx.disclosedNoCoverage &&
    !skipped.has('existingCoverage')
  ) {
    return buildPendingMeta(
      'ask_employer_coverage',
      'existingCoverage',
      'coverage_yes_no',
      lang === 'te'
        ? 'ప్రైవేట్ / సాఫ్ట్‌వేర్ ఉద్యోగులలో అందరికీ కంపెనీ బీమా ఉండకపోవచ్చు. ప్రస్తుతం మీ కంపెనీ ఇచ్చే గ్రూప్ హెల్త్ ఇన్సూరెన్స్ లేదా ESIC లేదా వ్యక్తిగత పాలసీ ఉందా?'
        : 'Not every private or software employee receives corporate health cover. Do you currently have employer-provided group medical insurance, ESIC, or a personal health policy?',
      YES_NO_OPTIONS
    );
  }

  // 6. Govt employee parent dependency follow-up
  if (
    (ctx.employmentType === 'central_govt' || ctx.employmentType === 'defence_ex_serviceman') &&
    (ctx.patientRelationship === 'father' || ctx.patientRelationship === 'mother' || ctx.patientRelationship === 'parent') &&
    ctx.parentMonthlyIncomeUnder9k === null &&
    !skipped.has('parentMonthlyIncomeUnder9k')
  ) {
    return buildPendingMeta(
      'ask_parent_income_ceiling',
      'parentMonthlyIncomeUnder9k',
      'yes_no',
      lang === 'te'
        ? 'CGHS/ECHS డిపెండెంట్ అర్హత కోసం, తల్లిదండ్రుల నెలవారీ ఆదాయం ₹9,000 + DR లోపు ఉండి, వారు ఉద్యోగితో నివసిస్తున్నారా?'
        : 'For CGHS/ECHS dependant parent eligibility, is the parent’s combined monthly income <= ₹9,000 + Dearness Relief and do they normally reside with the employee/pensioner?',
      YES_NO_OPTIONS
    );
  }

  // 7. General existing coverage check (stop if disclosedNoCoverage === true)
  if (ctx.existingCoverage.length === 0 && !ctx.disclosedNoCoverage && !skipped.has('existingCoverage')) {
    return buildPendingMeta(
      'ask_existing_coverage',
      'existingCoverage',
      'coverage_yes_no',
      lang === 'te'
        ? 'ప్రస్తుతం కుటుంబానికి ఏదైనా ఆరోగ్య బీమా (ప్రభుత్వ హెల్త్ కార్డు, కంపెనీ పాలసీ, లేదా ప్రైవేట్ మెడిక్లెయిమ్) ఉందా?'
        : 'Does the patient or family currently have any health coverage (government health card, employer policy, or personal health insurance)?',
      YES_NO_OPTIONS
    );
  }

  // 8. Ration card / household income bracket
  if (
    !ctx.rationCard &&
    !ctx.incomeTier &&
    ctx.employmentType !== 'state_govt' &&
    ctx.employmentType !== 'central_govt' &&
    (ctx.patientAge === null || ctx.patientAge < 70) &&
    !skipped.has('rationCard')
  ) {
    return buildPendingMeta(
      'ask_ration_income',
      'rationCard',
      'ration_or_income',
      lang === 'te'
        ? 'మీ కుటుంబానికి వైట్ / రైస్ రేషన్ కార్డు ఉందా, లేదా వార్షిక ఆదాయ వర్గం ₹5 లక్షల లోపు ఉందా?'
        : 'Does the household hold a White/Rice Ration Card, or fall within the broad annual income category of up to ₹5 lakh?',
      RATION_OPTIONS
    );
  }

  return null;
}

export function computeUnresolvedRequirements(ctx, assessments = []) {
  const unresolved = new Set();
  if (ctx.patientAge === null) unresolved.add('patientAge');
  if (!ctx.state) unresolved.add('state');
  if (!ctx.employmentType && !ctx.profession) unresolved.add('employmentType');
  if ((ctx.profession === 'student' || ctx.employmentType === 'student') && !ctx.parentEmploymentAnswered) {
    unresolved.add('parentEmployment');
  }
  if (ctx.existingCoverage.length === 0 && !ctx.disclosedNoCoverage) {
    unresolved.add('existingCoverage');
  }
  if (!ctx.rationCard && !ctx.incomeTier && (ctx.patientAge === null || ctx.patientAge < 70)) {
    unresolved.add('rationCard');
  }
  for (const s of assessments.slice(0, 2)) {
    for (const m of s.missingInformation || []) {
      unresolved.add(m);
    }
  }
  return Array.from(unresolved).slice(0, 6);
}

/**
 * Determines whether sufficient core context exists before showing full scheme
 * recommendations so short answers (age-only or bare "Student") don't dump premature results.
 */
export function hasMinimumContextForRecommendation(ctx, intent) {
  if (intent === 'health_card_identification') {
    return Boolean(ctx.healthCardType);
  }
  if (
    intent === 'hospital_empanelment' ||
    intent === 'claim_rejection_or_procedure' ||
    intent === 'insurance_bima_question' ||
    intent === 'overlapping_benefits'
  ) {
    return true;
  }
  const hasRealEmployment =
    Boolean(ctx.employmentType && ctx.employmentType !== 'student' && ctx.employmentType !== 'other') ||
    Boolean(ctx.parentEmploymentAnswered);
  const signalsCount = [
    ctx.patientAge !== null,
    Boolean(ctx.state),
    hasRealEmployment,
    Boolean(ctx.rationCard || ctx.incomeTier),
    ctx.existingCoverage.length > 0 && !ctx.hasUnspecifiedCoverage,
  ].filter(Boolean).length;

  return (
    signalsCount >= 2 ||
    (ctx.patientAge !== null && ctx.patientAge >= 70 && Boolean(ctx.state || ctx.existingCoverage.length > 0))
  );
}

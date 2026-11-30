/**
 * Universal Multilingual NLU: Intent Classification, Lifespan Age Parsing,
 * Profession/Employment Assessment & Structured Context Extraction.
 */

export function classifyAgeStage(ageInYears) {
  if (ageInYears === null || ageInYears === undefined) return null;
  if (ageInYears < 0.08) return 'newborn'; // ~0–28 days
  if (ageInYears < 13) return 'child';
  if (ageInYears < 18) return 'adolescent';
  if (ageInYears < 26) return 'young_adult';
  if (ageInYears < 46) return 'working_adult';
  if (ageInYears < 60) return 'middle_aged';
  if (ageInYears < 80) return 'senior_citizen';
  return 'elderly_80plus';
}

export function createEmptyContext(language = 'te') {
  return {
    language: language === 'en' ? 'en' : 'te',
    patientRelationship: null,
    patientAge: null, // numeric years (0 for infants < 1 yr; exact decimal in patientAgeDetails)
    patientAgeDetails: null, // { value, unit: 'days'|'months'|'years', ageInYears, displayLabel, stage }
    speakerAge: null,
    isMinor: false,
    patientGender: null,
    patientMaritalStatus: null,
    patientEarning: null,
    educationalStatus: null, // 'school' | 'college_student' | 'graduate' | null
    profession: null, // 'software_engineer' | 'teacher' | 'doctor' | 'farmer' | 'govt_employee' | 'private_employee' | 'business_owner' | 'daily_wage' | 'student' | 'unemployed' | 'homemaker' | 'retired_pensioner' | 'journalist' | 'defence_ex_serviceman' | 'other'
    professionLabel: null,
    parentMonthlyIncomeUnder9k: null,
    state: null,
    district: null,
    employmentType: null,
    employmentHolder: null,
    spouseEmploymentType: null,
    employmentMode: null,
    employeeMonthlyWageUnder21k: null,
    incomeTier: null,
    rationCard: null,
    existingCoverage: [],
    healthCardType: null,
    healthCardGoal: false,
    hospitalType: null,
    healthcareNeed: null, // 'scheme_discovery' | 'bill_check' | 'claim_rejection' | 'hospital_search' | 'discharge_prep' | 'doctor_prep' | 'insurance_advice' | 'urgent_emergency'
    urgentMedicalSituation: false,
    disabilityDisclosed: null,
    bimaContext: null,
    askedAboutEmpanelment: false,
    askedAboutClaimRejection: false,
    askedAboutOverlap: false,
    disclosedNoCoverage: false,
    hasUnspecifiedCoverage: false,
    parentEmploymentAnswered: false,
    employerProvidesHealthBenefit: null,
    skippedFields: [],
    correctionHistory: [],
  };
}

const AP_DISTRICTS = [
  ['chittoor', 'Chittoor', /chittoor|చిత్తూరు|chittor/i],
  ['tirupati', 'Tirupati', /tirupati|తిరుపతి/i],
  ['guntur', 'Guntur', /guntur|గుంటూరు/i],
  ['visakhapatnam', 'Visakhapatnam', /visakhapatnam|vizag|విశాఖపట్నం|వైజాగ్/i],
  ['vijayawada', 'NTR (Vijayawada)', /vijayawada|ntr district|విజయవాడ/i],
  ['krishna', 'Krishna', /krishna|machilipatnam|కృష్ణా/i],
  ['east_godavari', 'East Godavari', /east godavari|rajahmundry|rajamahendravaram|తూర్పు గోదావరి|రాజమండ్రి/i],
  ['west_godavari', 'West Godavari', /west godavari|bhimavaram|పశ్చిమ గోదావరి/i],
  ['kakinada', 'Kakinada', /kakinada|కాకినాడ/i],
  ['eluru', 'Eluru', /eluru|ఏలూరు/i],
  ['nellore', 'SPSR Nellore', /nellore|నెల్లూరు/i],
  ['prakasam', 'Prakasam', /prakasam|ongole|ప్రకాశం|ఒంగోలు/i],
  ['kurnool', 'Kurnool', /kurnool|కర్నూలు/i],
  ['nandyal', 'Nandyal', /nandyal|నంద్యాల/i],
  ['anantapur', 'Anantapur', /anantapur|అనంతపురం/i],
  ['kadapa', 'YSR Kadapa', /kadapa|cuddapah|కడప/i],
  ['vizianagaram', 'Vizianagaram', /vizianagaram|విజయనగరం/i],
  ['srikakulam', 'Srikakulam', /srikakulam|శ్రీకాకుళం/i],
  ['bapatla', 'Bapatla', /bapatla|బాపట్ల/i],
  ['palnadu', 'Palnadu', /palnadu|narasaraopet|పల్నాడు/i],
  ['anakapalli', 'Anakapalli', /anakapalli|అనకాపల్లి/i],
  ['konaseema', 'Konaseema', /konaseema|amalapuram|కోనసీమ/i],
  ['annamayya', 'Annamayya', /annamayya|rayachoti|అన్నమయ్య/i],
  ['sri_sathya_sai', 'Sri Sathya Sai', /sathya sai|puttaparthi|సత్యసాయి/i],
  ['alluri', 'Alluri Sitharama Raju', /alluri|paderu|అల్లూరి/i],
  ['manyam', 'Parvathipuram Manyam', /parvathipuram|manyam|మన్యం/i],
];

const NUMBER_WORDS = new Map([
  ['వంద', 100],
  ['నూట రెండు', 102],
  ['తొంభై', 90],
  ['ఎనభై ఐదు', 85],
  ['ఎనభై', 80],
  ['డెబ్బై ఐదు', 75],
  ['డెబ్బై రెండు', 72],
  ['డెబ్బై', 70],
  ['అరవై ఐదు', 65],
  ['అరవైఐదు', 65],
  ['అరవై', 60],
  ['యాభై ఐదు', 55],
  ['యాభై', 50],
  ['నలభై ఐదు', 45],
  ['నలభై', 40],
  ['ముప్పై', 30],
  ['ఇరవై ఏడు', 27],
  ['ఇరవై ఐదు', 25],
  ['ఇరవై ఒకటి', 21],
  ['ఇరవై', 20],
  ['పద్దెనిమిది', 18],
  ['పదిహేను', 15],
  ['పన్నెండు', 12],
  ['పది', 10],
  ['one hundred two', 102],
  ['one hundred', 100],
  ['ninety five', 95],
  ['ninety', 90],
  ['eighty five', 85],
  ['eighty', 80],
  ['seventy five', 75],
  ['seventy two', 72],
  ['seventy', 70],
  ['sixty five', 65],
  ['sixty-five', 65],
  ['sixty', 60],
  ['fifty five', 55],
  ['fifty', 50],
  ['forty five', 45],
  ['forty', 40],
  ['thirty five', 35],
  ['thirty', 30],
  ['twenty seven', 27],
  ['twenty five', 25],
  ['twenty one', 21],
  ['aravai aidu', 65],
  ['debbai rendu', 72],
  ['debbai', 70],
  ['aravai', 60],
  ['yabhai', 50],
  ['iravai aidu', 25],
]);

export function containsSensitiveIdentifier(text) {
  const digitsOnly = (text || '').replace(/\s+/g, '');
  return /\b\d{4}\s?\d{4}\s?\d{4}(\s?\d{2})?\b/.test(text || '') || /\d{12,14}/.test(digitsOnly);
}

export function detectQueryLanguage(text, currentLang = 'te') {
  const t = text || '';
  if (/[\u0C00-\u0C7F]/.test(t)) return 'te';
  if (/\b(telugu\s*lo|తెలుగులో)\b/i.test(t)) return 'te';
  if (/\b(in\s+english|english\s*lo)\b/i.test(t)) return 'en';
  if (
    /[a-zA-Z]{2,}/.test(t) &&
    /^[a-zA-Z0-9\s.,?!'"-]+$/.test(t) &&
    !/\b(nanna|amma|koduku|kuthuru|vayassu|bima|arogyasri|prabhutva|udyoga|naku|naaku|kadu|kaadu|undi|ledu|cheppandi|papa|babu|nelalu|rojulu|kavali|kosam|nenu|nuvvu|memu)\b/i.test(
      t
    )
  ) {
    return 'en';
  }
  return currentLang === 'en' ? 'en' : 'te';
}

/**
 * Parses patient & speaker ages in days, months, or years up to 115+ years.
 */
function extractUniversalAge(text) {
  const t = (text || '').trim();
  const lower = t.toLowerCase();

  let speakerAge = null;
  let workingText = t;

  // Distinguish speaker age from patient age when both appear (e.g. "I am 34, my 3 month old baby..." or "I am 15 asking for my grandmother 76")
  const speakerPrefixMatch = lower.match(
    /\bi\s+am\s+(\d{1,3})\s*(?:years?\s*old|yrs?\s*old|yrs\b)?[,;\s]+(?:and\s+)?(?:(?:asking|calling|checking|enquiring)\s+for\s+)?(?:my|our)\s+(?:baby|newborn|infant|son|daughter|child|father|mother|husband|wife|parent|grandfather|grandmother|grandparent|uncle|aunt|brother|sister|relative)/i
  );
  if (speakerPrefixMatch) {
    speakerAge = Number(speakerPrefixMatch[1]);
    workingText = lower.slice(speakerPrefixMatch[0].length - 20);
  }

  // 1. Newborn / days old ("14 days", "10 day old baby", "15 రోజుల పాప")
  const daysMatch = workingText.match(/(\d{1,3})\s*(?:days?\s*old|days?\b|రోజుల|రోజులు|rojulu)/i);
  if (daysMatch) {
    const days = Number(daysMatch[1]);
    if (days >= 0 && days <= 365) {
      const ageInYears = Number((days / 365).toFixed(3));
      return {
        speakerAge,
        patientAge: Math.floor(ageInYears),
        details: {
          value: days,
          unit: 'days',
          ageInYears,
          displayLabel: `${days} days`,
          stage: classifyAgeStage(ageInYears),
        },
      };
    }
  }

  if (/\b(newborn|new\s*born|just\s*born|neonate)\b|నవజాత\s*శిశువు|పుట్టిన\s*బిడ్డ/i.test(workingText)) {
    return {
      speakerAge,
      patientAge: 0,
      details: {
        value: 7,
        unit: 'days',
        ageInYears: 0.02,
        displayLabel: 'Newborn',
        stage: 'newborn',
      },
    };
  }

  // 2. Months old ("6 months old", "18 months", "8 నెలల బాబు")
  const monthsMatch = workingText.match(/(\d{1,2})\s*(?:months?\s*old|months?\b|నెలల|నెలలు|nelalu|nelala)/i);
  if (monthsMatch) {
    const months = Number(monthsMatch[1]);
    if (months >= 1 && months <= 36) {
      const ageInYears = Number((months / 12).toFixed(2));
      return {
        speakerAge,
        patientAge: Math.floor(ageInYears),
        details: {
          value: months,
          unit: 'months',
          ageInYears,
          displayLabel: `${months} months`,
          stage: classifyAgeStage(ageInYears),
        },
      };
    }
  }

  // 3. Years (0 to 115, including 100+)
  const explicitYears = workingText.match(
    /(?:age\s*(?:is|of|:)?\s*|aged\s*|వయస్సు\s*|వయసు\s*|vayassu\s*|vayasu\s*)(\d{1,3})\b|\b(\d{1,3})\s*(?:years?\s*old|yrs?\s*old|yrs\b|years\b|సంవత్సరాలు|సంవత్సరాల|ఏళ్లు|ఏళ్ల)|(?:mother|father|parent|son|daughter|wife|husband|patient|grandfather|grandmother|i\s*am|i'm|she\s*is|he\s*is)\s+(?:is|am|aged)?\s*(\d{1,3})\b/i
  );
  if (explicitYears) {
    const num = Number(explicitYears[1] || explicitYears[2] || explicitYears[3]);
    if (num >= 0 && num <= 115) {
      return {
        speakerAge,
        patientAge: num,
        details: {
          value: num,
          unit: 'years',
          ageInYears: num,
          displayLabel: `${num} years`,
          stage: classifyAgeStage(num),
        },
      };
    }
  }

  const standalone = lower.trim().match(/^(\d{1,3})\.?$/);
  if (standalone) {
    const num = Number(standalone[1]);
    if (num >= 0 && num <= 115) {
      return {
        speakerAge,
        patientAge: num,
        details: {
          value: num,
          unit: 'years',
          ageInYears: num,
          displayLabel: `${num} years`,
          stage: classifyAgeStage(num),
        },
      };
    }
  }

  if (/\b70\+\b|\babove\s+70\b|\bover\s+70\b|70\s*పైబడిన|డెబ్బై\s*పైబడిన/.test(lower)) {
    return {
      speakerAge,
      patientAge: 70,
      details: {
        value: 70,
        unit: 'years',
        ageInYears: 70,
        displayLabel: '70+ years',
        stage: 'senior_citizen',
      },
    };
  }

  for (const [phrase, num] of NUMBER_WORDS.entries()) {
    if (lower.includes(phrase)) {
      return {
        speakerAge,
        patientAge: num,
        details: {
          value: num,
          unit: 'years',
          ageInYears: num,
          displayLabel: `${num} years`,
          stage: classifyAgeStage(num),
        },
      };
    }
  }

  return { speakerAge, patientAge: null, details: null };
}

/**
 * Detects which specific health card / scheme / digital ID the user is referring to.
 * Never requests or stores Aadhaar, ABHA, or raw card numbers.
 */
export function parseHealthCardChoice(text) {
  const t = (text || '').trim();
  if (!t) return null;
  if (/(abha|abdm|health\s*id\s*card|ఆభా|హెల్త్\s*ఐడి)/i.test(t)) return 'abha';
  if (/(vaya\s*vandana|వయ\s*వందన|70\+\s*(?:ayushman|pmjay|card))/i.test(t)) return 'vaya_vandana';
  if (/(pm-?jay|ayushman\s*bharat|ayushman\s*card|nha\s*card|ఆయుష్మాన్)/i.test(t)) return 'pmjay';
  if (/(ntr\s*vaidya|vaidya\s*seva|aarogyasri|arogyasri|వైద్య\s*సేవ|ఆరోగ్యశ్రీ|ysr\s*aarogyasri)/i.test(t)) return 'ntr_vaidya_seva';
  if (/(ap\s*ehs|\behs\b|employee\s*health\s*scheme|ఉద్యోగుల\s*ఆరోగ్య\s*పథకం)/i.test(t)) return 'ap_ehs';
  if (/\bcghs\b/i.test(t)) return 'cghs';
  if (/\besic?\b/i.test(t)) return 'esic';
  if (/\bechs\b/i.test(t)) return 'echs';
  if (/(employer|corporate|company|group\s*(?:health|mediclaim)|కంపెనీ\s*కార్డు)/i.test(t)) return 'employer_cover';
  if (/(private\s*(?:health|insurance)|mediclaim|star\s*health|hdfc\s*ergo|icici\s*lombard|వ్యక్తిగత\s*(?:బీమా|కార్డు))/i.test(t)) return 'private_insurance';
  if (/(not\s*sure|unknown|don'?t\s*know|unsure|check\s*card|తెలియదు|ఏ\s*కార్డో\s*తెలియదు)/i.test(t)) return 'unknown';
  return null;
}

/**
 * Step 4 of Pipeline: Interpret short, multilingual, or conversational answers
 * specifically in relation to the assistant's active pendingQuestion BEFORE
 * falling back to general out-of-scope checks.
 */
export function interpretPendingAnswer(text, pendingQuestion, prevContext = {}) {
  const t = (text || '').trim();
  const lower = t.toLowerCase();
  const field = pendingQuestion?.field || prevContext?._lastAskedField || null;

  if (!t || !field) {
    return { matchedPending: false, updates: {}, clarificationNeeded: null };
  }

  // Universal Skip / Not Sure handling (except healthCardType "not sure" -> explains card identification)
  const isPureSkip = /^(skip|skip\s+this|దాటవేయండి|వదిలేయండి)$/i.test(t);
  const isNotSure = /^(not\s+sure|don'?t\s+know|unsure|no\s+idea|తెలియదు)$/i.test(t);
  if (isPureSkip || (isNotSure && field !== 'healthCardType')) {
    return {
      matchedPending: true,
      updates: { skippedField: field },
      clarificationNeeded: null,
    };
  }

  // If user is asking a distinct new question (starts with What/How/Which/Can/Check bill/Emergency),
  // let intent detector check topic shift unless it's clearly answering the pending prompt.
  const looksLikeSeparateOffTopicQuestion =
    /^(what\s+is\s+(?:the\s+)?(?:weather|cricket|score|time|capital|stock|movie|recipe)|who\s+won|tell\s+me\s+a\s+joke|write\s+(?:a\s+)?poem)/i.test(
      t
    );
  if (looksLikeSeparateOffTopicQuestion) {
    return { matchedPending: false, updates: {}, clarificationNeeded: null };
  }

  switch (field) {
    case 'patientAge': {
      const ageParsed = extractUniversalAge(t);
      if (ageParsed.patientAge !== null) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      if (/^(newborn|baby|infant|child|minor|adult|senior|elderly|చిన్నారి|పెద్దవారు|సీనియర్)$/i.test(t)) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'employmentType': {
      if (
        /^(other|other\s+employment|something\s+else|ఇతర|వేరే|others?)$/i.test(t)
      ) {
        return {
          matchedPending: true,
          updates: {
            employmentType: 'other',
            profession: 'other',
            professionLabel: 'Other Occupation',
          },
          clarificationNeeded: { field: 'employmentType_clarify', reason: 'other_ambiguous' },
        };
      }
      const empAnswerPattern =
        /(student|studying|college|school|b\.?tech|mba|mbbs|degree|pupil|scholar|విద్యార్థి|విద్యార్థిని|చదువుకుంటున్న|చదువుతున్న|private|corporate|it\b|software|developer|engineer|tech|mnc|company|salaried|govt|government|state\s*gov|central\s*gov|psu|teacher|professor|lecturer|doctor|nurse|farmer|agriculture|cultivator|business|trader|shop|merchant|self[-\s]?employed|daily\s*wage|worker|coolie|driver|delivery|gig|retired|pensioner|pension|ex-?serviceman|army|navy|air\s*force|military|homemaker|housewife|unemployed|not\s+employed|no\s+job|jobless|don'?t\s+work|not\s+working|looking\s+for\s+work|ప్రైవేట్|ప్రభుత్వ|రైతు|సాఫ్ట్‌వేర్|రిటైర్డ్|పెన్షనర్|ఉద్యోగం\s*లేదు|స్వయం\s*ఉపాధి|గృహిణి|కూలీ)/i;
      if (empAnswerPattern.test(t)) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'parentEmployment': {
      const parentEmpUpdates = { parentEmploymentAnswered: true, employmentHolder: 'parent' };
      if (/(no\s+job|not\s+employed|unemployed|no\s+govt|none|లేదు|ఉద్యోగం\s*లేదు|ప్రభుత్వ\s*ఉద్యోగం\s*లేదు)/i.test(t)) {
        return { matchedPending: true, updates: parentEmpUpdates, clarificationNeeded: null };
      }
      if (/(govt|government|state|central|army|navy|defence|defense|ex-?serviceman|private|corporate|company|employer|it\b|software|teacher|doctor|farmer|agriculture|business|self[-\s]?employed|retired|pension|daily\s*wage|worker|ప్రభుత్వ|ప్రైవేట్|రైతు|రిటైర్డ్|వ్యాపార|yes|no|other|తెలియదు)/i.test(t)) {
        return { matchedPending: true, updates: parentEmpUpdates, clarificationNeeded: null };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'state': {
      // Check recognized state/district first, or short 1-3 word city/district reply
      const hasKnownLoc =
        AP_DISTRICTS.some(([, , pat]) => pat.test(t)) ||
        /(andhra\s*pradesh|\bap\b|telangana|\bts\b|hyderabad|warangal|karimnagar|khammam|nizamabad|karnataka|tamil\s*nadu|maharashtra|delhi|bengaluru|bangalore|chennai|mumbai|other\s*(?:indian\s*)?state|ఆంధ్రప్రదేశ్|తెలంగాణ|హైదరాబాద్|ఇతర\s*రాష్ట్రం)/i.test(
          t
        );
      if (hasKnownLoc) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      // Concise 1-3 word geographic name when explicitly asked for state/district (excluding obvious non-places)
      const wordCount = t.split(/\s+/).length;
      if (
        wordCount <= 3 &&
        !/\b(weather|cricket|score|joke|movie|song|recipe|hello|hi|bye)\b/i.test(t) &&
        /^[a-zA-Z\u0C00-\u0C7F.\-\s]{2,40}$/.test(t)
      ) {
        return {
          matchedPending: true,
          updates: { district: t, state: prevContext.state || 'Andhra Pradesh' },
          clarificationNeeded: null,
        };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'existingCoverage':
    case 'existingCoverageType': {
      if (/^(no|none|nope|nothing|uninsured|no\s+insurance|no\s+cover|లేదు|బీమా\s*లేదు|ఇన్సూరెన్స్\s*లేదు)$/i.test(t)) {
        return {
          matchedPending: true,
          updates: {
            disclosedNoCoverage: true,
            hasUnspecifiedCoverage: false,
            employerProvidesHealthBenefit: false,
            addCoverageTag: 'none',
          },
          clarificationNeeded: null,
        };
      }
      if (/^(yes|yeah|yep|have|we\s+have|ఉంది|అవును|ఉన్నది)$/i.test(t)) {
        return {
          matchedPending: true,
          updates: { hasUnspecifiedCoverage: true },
          clarificationNeeded: { field: 'existingCoverageType', reason: 'coverage_type_needed' },
        };
      }
      if (
        /(ehs|cghs|esic?|echs|pmjay|pm-jay|ayushman|aarogyasri|arogyasri|ntr\s*vaidya|employer|corporate|company|group|private|mediclaim|star|hdfc|icici|bima|బీమా|ఇన్సూరెన్స్|ఆరోగ్యశ్రీ|ఆయుష్మాన్)/i.test(
          t
        )
      ) {
        return {
          matchedPending: true,
          updates: { hasUnspecifiedCoverage: false, disclosedNoCoverage: false },
          clarificationNeeded: null,
        };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'rationCard': {
      if (/^(yes|yeah|have|ఉంది|అవును)$/i.test(t)) {
        return {
          matchedPending: true,
          updates: { rationCard: 'white_rice', incomeTier: prevContext.incomeTier || 'under_5lakh' },
          clarificationNeeded: null,
        };
      }
      if (/^(no|none|nope|లేదు)$/i.test(t)) {
        return {
          matchedPending: true,
          updates: { rationCard: 'none' },
          clarificationNeeded: null,
        };
      }
      if (/(white|rice|aay|antyodaya|pink|apl|bpl|lakh|income|పేద|రేషన్|కార్డు|లక్ష|\d+\s*k|\d+\s*l)/i.test(t)) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'parentMonthlyIncomeUnder9k': {
      if (/^(yes|yeah|under|below|less|అవును|ఉంది)/i.test(t)) {
        return {
          matchedPending: true,
          updates: { parentMonthlyIncomeUnder9k: true },
          clarificationNeeded: null,
        };
      }
      if (/^(no|nope|above|more|higher|లేదు|కాదు)/i.test(t)) {
        return {
          matchedPending: true,
          updates: { parentMonthlyIncomeUnder9k: false },
          clarificationNeeded: null,
        };
      }
      if (/\d{3,6}/.test(t)) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'hospitalType': {
      if (/(govt|government|public|ggh|svims|aiims|nims|private|corporate|empaneled|empanelled|network|ప్రభుత్వ|ప్రైవేట్)/i.test(t)) {
        return { matchedPending: true, updates: {}, clarificationNeeded: null };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    case 'healthCardType': {
      const cardChoice = parseHealthCardChoice(t);
      if (cardChoice) {
        return {
          matchedPending: true,
          updates: { healthCardType: cardChoice, healthCardGoal: true },
          clarificationNeeded: null,
        };
      }
      if (/^(pmjay|pm-jay|ayushman|ntr|aarogyasri|ehs|cghs|esic|echs|abha|private|employer|company|govt|government|other)$/i.test(t)) {
        return {
          matchedPending: true,
          updates: { healthCardType: parseHealthCardChoice(t) || 'unknown', healthCardGoal: true },
          clarificationNeeded: null,
        };
      }
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
    }

    default:
      return { matchedPending: false, updates: {}, clarificationNeeded: null };
  }
}

export function detectIntent(text, extracted, prevContext, pendingResult = null) {
  const lower = (text || '').toLowerCase();

  if (!text || text.trim().length < 2 || /^[\s.,!?'"-]+$/.test(text)) {
    return 'unclear';
  }
  if (containsSensitiveIdentifier(text)) {
    return 'privacy_alert';
  }

  // 1. Urgent emergency safety override
  if (
    /(chest\s+pain|severe\s+bleeding|unconscious|not\s+breathing|heart\s+attack\s+now|stroke\s+now|emergency\s+right\s+now|call\s+ambulance|గుండె\s*నొప్పి\s*వస్తోంది|అపస్మారక|అత్యవసర\s*పరిస్థితి)/i.test(
      lower
    )
  ) {
    return 'urgent_emergency';
  }

  // 2. Explicit workflow / correction switches take priority
  if (/(actually|correction|wrong|mistake|instead|not\s+my\s+|కాదు|మార్చ|తప్పు|kadu|kaadu)/i.test(lower)) {
    return 'correction';
  }
  if (/(action\s*plan|summary\s*report|my\s*plan|generate.*plan|యాక్షన్\s*ప్లాన్)/i.test(lower)) {
    return 'action_plan_request';
  }
  if (/(check.*bill|hospital\s+bill|bill\s+shield|duplicate\s+charge|overcharg|ఆసుపత్రి\s*బిల్లు\s*తనిఖీ)/i.test(lower)) {
    return 'bill_review_request';
  }
  if (
    /(why\s+is\s+this\s+item|marked\s+red|charge\s+suspicious|items\s+should\s+i\s+clarify|confirmed\s+calculation\s+difference|health\s+card\s+cover\s+these\s+expenses|bill\s+discrepanc|explain\s+this\s+bill|red\s+finding|amber\s+finding)/i.test(
      lower
    ) ||
    Boolean(prevContext?.activeBillSummary && /(red|amber|green|bill|discrepanc|clarify|deduction|estimate|consumable|duplicate|cover|contact|next)/i.test(lower))
  ) {
    return 'bill_question_qa';
  }
  if (/(discharge|డిశ్చార్జ్|final\s+settlement\s+checklist)/i.test(lower)) {
    return 'discharge_prep';
  }
  if (/(questions?\s+for\s+(?:the\s+)?doctor|ask\s+the\s+doctor|డాక్టర్‌ను\s*ఏం\s*అడగాలి)/i.test(lower)) {
    return 'doctor_prep';
  }
  if (/(reject|denied|declined|refused|claim\s+status|pre-?auth|appeal|tiraskarincharu)/i.test(lower)) {
    return 'claim_rejection_or_procedure';
  }
  if (
    /(empanel|network\s+hospital|accept\s+this|hospital\s+accept|accept\s+[\w\s]+(?:vaidya|aarogyasri|pmjay|ayushman|ehs|cghs|esic|echs|scheme)|find\s+hospital|which\s+hospital|nearest\s+hospital|చెల్లుతుందా|ఆసుపత్రిలో\s*పనిచేస్తుందా|ఏ\s*ఆసుపత్రి)/i.test(
      lower
    )
  ) {
    return 'hospital_empanelment';
  }
  if (/(both|together|simultaneous|overlap|already\s+have.*can\s+i|choose\s+between|still\s+enroll|additional\s+aid|stack|రెండూ|కలిపి|ఒకేసారి)/i.test(lower)) {
    return 'overlapping_benefits';
  }
  if (pendingResult?.matchedPending && extracted._pendingField === 'healthCardType') {
    return 'health_card_identification';
  }
  const hasNegatedHealthCard = /\b(?:no|don'?t\s+have|do\s+not\s+have|without|neither)\s+(?:\w+\s+){0,2}(?:health|medical|abha|govt|government)?\s*card\b|కార్డు\s*లేదు/i.test(
    lower
  );
  if (
    !hasNegatedHealthCard &&
    (/(?:i\s+have|we\s+have|my|holding|check\s+(?:my\s+)?|identify|what\s+does.*cover|what\s+is\s+(?:this|my)\s+)\s*(?:a\s+|an\s+)?(?:\w+\s+){0,2}(?:health|medical|abha|ayushman|vaidya\s*seva|aarogyasri|ehs|cghs|esic|echs)\s*(?:card|id)|(?:నా|మా)\s*దగ్గర\s*(?:హెల్త్|ఆరోగ్య|ఆభా|ఆయుష్మాన్)\s*కార్డు\s*ఉంది|హెల్త్\s*కార్డు\s*గురించి/i.test(
      lower
    ) ||
      Boolean(extracted.healthCardGoal && /(card|abha|కార్డు|ఆభా)/i.test(lower)))
  ) {
    return 'health_card_identification';
  }

  // 3. Pending-question contextual answers MUST NEVER be rejected as off_topic
  if (pendingResult?.matchedPending) {
    if (
      extracted.employmentType &&
      ['state_govt', 'central_govt', 'defence_ex_serviceman', 'contractual_govt', 'journalist', 'psu'].includes(
        extracted.employmentType
      )
    ) {
      return 'govt_employee_dependant';
    }
    return 'scheme_discovery';
  }

  // 4. General healthcare/scheme domain signals (expanded cleanly without breaking genuine off-topic triggers)
  const turnAge = extractUniversalAge(text);
  const healthcareSignals =
    /(hospital|scheme|insurance|bima|beema|బీమా|పథక|ఆసుపత్రి|వైద్య|చికిత్స|బిల్|bill|claim|cashless|reimbursement|ayushman|pmjay|pm-jay|vaya|vandana|aarogyasri|arogyasri|vaidya|ehs|cghs|esic|echs|cmrf|ran|hmdg|pmnrf|wjhs|doctor|surgery|operation|admit|treatment|pension|employee|ration|rice\s*card|white\s*card|income|district|జిల్లా|వయస్సు|వయసు|ఏళ్లు|ఏళ్ల|సంవత్సర|age|years?\s*old|months?\s*old|days?\s*old|patient|father|mother|నాన్న|అమ్మ|son|daughter|కొడుకు|కూతురు|baby|newborn|infant|child|పాప|బాబు|నెలల|రోజుల|grandfather|grandmother|grandparent|wife|husband|nanna|amma|udyoga|prabhutva|parent|dependant|dependent|senior|70|tpa|ped|waiting|moratorium|co-?pay|deductible|network|empanel|naku|self|myself|నా\s*కోసం|నాకు|అవును|కాదు|yes|no|లేదు|ఉంది|skip|not\s*sure|software|engineer|teacher|farmer|student|studying|విద్యార్థి|చదువుతున్న|business|daily\s*wage|unemployed|retired|discharge|appeal|helpline|contact|action\s*plan|andhra\s*pradesh|telangana|guntur|vijayawada|visakhapatnam|tirupati|kurnool|chittoor|nellore|red|amber|green|suspicious|clarify|card|abha|calculation|difference)/i;

  if (!healthcareSignals.test(text) && turnAge.patientAge === null) {
    if (/^\d{1,3}$/.test(text.trim()) && prevContext?.patientAge === null) {
      return 'scheme_discovery';
    }
    return 'off_topic';
  }

  if (
    extracted.employmentType &&
    ['state_govt', 'central_govt', 'defence_ex_serviceman', 'contractual_govt', 'journalist', 'psu'].includes(
      extracted.employmentType
    )
  ) {
    return 'govt_employee_dependant';
  }
  if (/(reimburse|cashless\s+procedure|how\s+does\s+cashless\s+work)/i.test(lower)) {
    return 'claim_rejection_or_procedure';
  }
  if (
    /(bima|beema|బీమా|life\s+insurance|accident\s+insurance|family\s+floater|waiting\s+period|pre-?existing|moratorium|co-?pay|deductible|term\s+plan|lic\b|pmjjby|pmsby)/i.test(
      lower
    ) &&
    !/(pmjay|aarogyasri|ntr|cmrf|ehs|cghs|esic|echs|government\s+scheme|ప్రభుత్వ\s+పథక)/i.test(lower)
  ) {
    return 'insurance_bima_question';
  }

  return 'scheme_discovery';
}

export function extractAndMergeContext(
  text,
  prevContext = createEmptyContext(),
  pendingQuestion = null
) {
  const next = {
    ...prevContext,
    existingCoverage: [...(prevContext.existingCoverage || [])],
    skippedFields: [...(prevContext.skippedFields || [])],
    correctionHistory: [...(prevContext.correctionHistory || [])],
  };

  const t = (text || '').trim();
  const lower = t.toLowerCase();

  // Step 4: Interpret user response relative to active pendingQuestion FIRST
  const pendingResult = interpretPendingAnswer(t, pendingQuestion, prevContext);
  if (pendingResult.matchedPending && pendingResult.updates) {
    const u = pendingResult.updates;
    if (u.skippedField && !next.skippedFields.includes(u.skippedField)) {
      next.skippedFields.push(u.skippedField);
    }
    if (u.employmentType) next.employmentType = u.employmentType;
    if (u.profession) next.profession = u.profession;
    if (u.professionLabel) next.professionLabel = u.professionLabel;
    if (u.parentEmploymentAnswered) next.parentEmploymentAnswered = true;
    if (u.employmentHolder) next.employmentHolder = u.employmentHolder;
    if (u.district && !next.district) next.district = u.district;
    if (u.state && !next.state) next.state = u.state;
    if (u.healthCardType) next.healthCardType = u.healthCardType;
    if (u.healthCardGoal) next.healthCardGoal = true;
    next._pendingField = pendingQuestion?.field || prevContext._lastAskedField || null;
    if (u.disclosedNoCoverage) {
      next.disclosedNoCoverage = true;
      next.hasUnspecifiedCoverage = false;
    }
    if (u.hasUnspecifiedCoverage !== undefined) {
      next.hasUnspecifiedCoverage = u.hasUnspecifiedCoverage;
    }
    if (u.employerProvidesHealthBenefit !== undefined) {
      next.employerProvidesHealthBenefit = u.employerProvidesHealthBenefit;
    }
    if (u.addCoverageTag && !next.existingCoverage.includes(u.addCoverageTag)) {
      next.existingCoverage.push(u.addCoverageTag);
    }
    if (u.rationCard) next.rationCard = u.rationCard;
    if (u.incomeTier) next.incomeTier = u.incomeTier;
    if (u.parentMonthlyIncomeUnder9k !== undefined) {
      next.parentMonthlyIncomeUnder9k = u.parentMonthlyIncomeUnder9k;
    }
  }

  // Legacy skip support when _lastAskedField present even if matchedPending missed custom phrasing
  if (
    /^(skip|not\s+sure|don'?t\s+know|unsure|తెలియదు)$/i.test(t) &&
    (pendingQuestion?.field || prevContext._lastAskedField) &&
    (pendingQuestion?.field || prevContext._lastAskedField) !== 'healthCardType'
  ) {
    const f = pendingQuestion?.field || prevContext._lastAskedField;
    if (!next.skippedFields.includes(f)) {
      next.skippedFields.push(f);
    }
  }

  // Urgent situation flag
  if (
    /(chest\s+pain|severe\s+bleeding|unconscious|not\s+breathing|heart\s+attack\s+now|stroke\s+now|emergency\s+right\s+now|call\s+ambulance|గుండె\s*నొప్పి\s*వస్తోంది|అపస్మారక|అత్యవసర\s*పరిస్థితి)/i.test(
      lower
    )
  ) {
    next.urgentMedicalSituation = true;
    next.healthcareNeed = 'urgent_emergency';
  }

  // Relationship extraction (supporting newborns/grandparents/self corrections)
  const parentIsEmployeeContext =
    /(?:my\s+father|my\s+mother|మా\s*నాన్న|మా\s*అమ్మ)\s+(?:is|was)\s+(?:a\s+|an\s+)?(?:retired\s+)?(?:regular\s+)?(?:central|state|ap|govt|government|ex-?serviceman|military|army|software|teacher|doctor|farmer|private)/i.test(
      t
    );
  const childPatientMatch =
    /(my\s+(?:newborn|baby|infant|child|son)|మా\s*(?:బాబు|పాప|కొడుకు|అబ్బాయి)|koduku|his\s+(?:\d+\s+year\s+old\s+)?son|her\s+(?:\d+\s+year\s+old\s+)?son|\bson\s+aged\s+\d+|my\s+daughter|మా\s*(?:కూతురు|అమ్మాయి)|kuthuru|his\s+(?:unmarried\s+|unemployed\s+)?daughter|her\s+(?:unmarried\s+|unemployed\s+)?daughter|daughter\s+aged\s+\d+)/i;

  const selfCorrection =
    /(?:not\s+(?:for\s+)?my\s+(?:father|mother|dad|mom|son|daughter|parent|baby|child)|actually\s+(?:it\s+is\s+|it's\s+)?for\s+me|for\s+myself|i\s+am\s+the\s+patient|కాదు\s*నా\s*కోసం|నాన్న\s*కోసం\s*కాదు|అమ్మ\s*కోసం\s*కాదు|నన్నే\s*చేర్చారు|naku\s+kadu.*naa\s+kosam|nanna\s+kosam\s+kadu)/i;

  if (selfCorrection.test(t)) {
    if (next.patientRelationship && next.patientRelationship !== 'self') {
      next.correctionHistory.push(`relationship:${next.patientRelationship}->self`);
    }
    next.patientRelationship = 'self';
  } else if (/(my\s+(?:newborn|baby|infant)|newborn\s+baby|నవజాత\s*శిశువు|మా\s*(?:బాబు|పాప)\s*(?:కి|కు)?\s*\d*\s*(?:రోజు|నెల))/i.test(t)) {
    next.patientRelationship = 'child';
  } else if (
    /(his\s+(?:\d+\s+year\s+old\s+|unemployed\s+|unmarried\s+)*son|\bson\s+aged\s+\d+|my\s+son|మా\s*కొడుకు|మా\s*అబ్బాయి|koduku)/i.test(
      t
    )
  ) {
    next.patientRelationship = 'son';
    next.patientGender = 'male';
    if (parentIsEmployeeContext) next.employmentHolder = 'parent';
  } else if (
    /(his\s+(?:unmarried\s+|unemployed\s+|divorced\s+|widowed\s+)*daughter|her\s+(?:unmarried\s+|unemployed\s+)*daughter|daughter\s+aged\s+\d+|my\s+daughter|మా\s*కూతురు|మా\s*అమ్మాయి|kuthuru)/i.test(
      t
    )
  ) {
    next.patientRelationship = 'daughter';
    next.patientGender = 'female';
    if (parentIsEmployeeContext) next.employmentHolder = 'parent';
  } else if (
    /(my\s+grandfather|my\s+grandmother|తాతయ్య|అమ్మమ్మ|నానమ్మ)/i.test(t)
  ) {
    next.patientRelationship = 'grandparent';
  } else if (
    /(my\s+father|మా\s*నాన్న|నాన్నగార|nanna|naanna|tandri)/i.test(t) &&
    !/(నన్నే|for me|myself)/i.test(t) &&
    !childPatientMatch.test(t)
  ) {
    if (next.patientRelationship && next.patientRelationship !== 'father') {
      next.correctionHistory.push(`relationship:${next.patientRelationship}->father`);
    }
    next.patientRelationship = 'father';
  } else if (
    /(my\s+mother|మా\s*అమ్మ|అమ్మగార|amma\b|talli)/i.test(t) &&
    !/(for me|myself)/i.test(t) &&
    !childPatientMatch.test(t)
  ) {
    next.patientRelationship = 'mother';
  } else if (/(my\s+wife|my\s+husband|spouse|భార్య|భర్త)/i.test(t)) {
    next.patientRelationship = 'spouse';
  } else if (
    /(myself|for\s+me\b|i\s+am\s+admitted|నా\s*కోసం|నాకు|నన్ను|naa\s+kosam|naaku)/i.test(t) &&
    !next.patientRelationship
  ) {
    next.patientRelationship = 'self';
  }

  // Universal Age extraction
  const ageInfo = extractUniversalAge(t);
  if (ageInfo.speakerAge !== null) next.speakerAge = ageInfo.speakerAge;
  if (ageInfo.patientAge !== null) {
    if (next.patientAge !== null && next.patientAge !== ageInfo.patientAge) {
      next.correctionHistory.push(`age:${next.patientAge}->${ageInfo.patientAge}`);
    }
    next.patientAge = ageInfo.patientAge;
    next.patientAgeDetails = ageInfo.details;
    next.isMinor = (ageInfo.details?.ageInYears ?? ageInfo.patientAge) < 18;
  }

  // Marital, educational & earning status
  if (/\b(unmarried|single)\b|పెళ్లి\s*కాలేదు|అవివాహిత/i.test(t)) next.patientMaritalStatus = 'unmarried';
  if (/\b(married)\b|పెళ్లి\s*అయింది/i.test(t)) next.patientMaritalStatus = 'married';
  if (/\b(widowed|divorced|deserted|separated)\b|విడాకులు|వితంతువు/i.test(t)) {
    next.patientMaritalStatus = 'widowed_divorced';
  }
  if (
    /(student|studying|college\s+student|b\.?tech|mba|mbbs|degree|school\s+student|విద్యార్థి|విద్యార్థిని|చదువుకుంటున్న|చదువుతున్న)/i.test(
      t
    )
  ) {
    next.educationalStatus = /school/i.test(t) ? 'school' : 'college_student';
    next.profession = 'student';
    next.professionLabel = 'Student';
    if (!next.employmentType || next.employmentType === 'other') {
      next.employmentType = 'student';
    }
    next.patientEarning = false;
  }
  if (/\b(unemployed|not\s+employed|not\s+earning|no\s+job)\b|ఉద్యోగం\s*లేదు/i.test(t)) {
    next.patientEarning = false;
    if (!next.profession) {
      next.profession = 'unemployed';
      next.professionLabel = 'Not Employed';
    }
  } else if (/\b(earning|salaried|working)\b|ఉద్యోగం\s*చేస్తున్న/i.test(t)) {
    next.patientEarning = true;
  }

  // Profession recognition (open-ended & broad)
  const professionRules = [
    ['software_engineer', 'Software Engineer / IT Professional', /(software\s+engineer|developer|programmer|it\s+employee|tech\s+worker|సాఫ్ట్‌వేర్)/i, 'private_formal'],
    ['teacher', 'Teacher / Lecturer', /(\bteacher\b|lecturer|professor|school\s+staff|ఉపాధ్యాయ)/i, null],
    ['doctor', 'Doctor / Healthcare Professional', /(\bdoctor\b|physician|nurse|surgeon|వైద్యుడు)/i, null],
    ['farmer', 'Farmer / Agricultural Worker', /(\bfarmer\b|agriculture|cultivator|రైతు|వ్యవసాయ)/i, 'self_employed'],
    ['business_owner', 'Business Owner / Trader', /(business\s+owner|shop\s+owner|merchant|entrepreneur|వ్యాపార)/i, 'self_employed'],
    ['daily_wage', 'Daily Wage / Informal Worker', /(daily\s+wage|coolie|construction\s+worker|auto\s+driver|gig\s+worker|delivery|కూలీ|డ్రైవర్)/i, 'self_employed'],
    ['student', 'Student', /(\bstudent\b|college\s+student|b\.?tech|mba|mbbs|degree|studying|విద్యార్థి|విద్యార్థిని|చదువుకుంటున్న|చదువుతున్న)/i, 'student'],
    ['unemployed', 'Not Employed / Seeking Work', /(\bunemployed\b|not\s+employed|jobless|no\s+job|ఉద్యోగం\s+లేదు)/i, 'unemployed'],
    ['homemaker', 'Homemaker', /(homemaker|housewife|గృహిణి)/i, 'unemployed'],
  ];

  const answeringParentEmpForStudent =
    pendingQuestion?.field === 'parentEmployment' && prevContext.profession === 'student';

  for (const [profKey, profLabel, pattern, impliedEmp] of professionRules) {
    if (pattern.test(t)) {
      if (!answeringParentEmpForStudent) {
        next.profession = profKey;
        next.professionLabel = profLabel;
      } else {
        next.employmentHolder = 'parent';
      }
      if (
        impliedEmp &&
        (!next.employmentType || next.employmentType === 'other' || answeringParentEmpForStudent)
      ) {
        next.employmentType = impliedEmp;
      }
      break;
    }
  }

  // Disability disclosure
  if (/(disabled|disability|differently\s+abled|divyang|pwd|mental\s+retardation|blindness|locomotor|దివ్యాంగ|వికలాంగ)/i.test(t)) {
    next.disabilityDisclosed = true;
  }

  // District & State extraction
  for (const [, canonicalDistrict, pattern] of AP_DISTRICTS) {
    if (pattern.test(t)) {
      if (next.district && next.district !== canonicalDistrict) {
        next.correctionHistory.push(`district:${next.district}->${canonicalDistrict}`);
      }
      next.district = canonicalDistrict;
      next.state = 'Andhra Pradesh';
      break;
    }
  }
  if (/\bandhra\s*pradesh\b|\bap\b|ఆంధ్రప్రదేశ్/i.test(t)) {
    next.state = 'Andhra Pradesh';
  } else if (/\btelangana\b|హైదరాబాద్|hyderabad|warangal|తెలంగాణ/i.test(t)) {
    if (!next.state) next.state = 'Telangana';
  } else if (/(karnataka|tamil\s*nadu|maharashtra|delhi|bengaluru|chennai|mumbai)/i.test(t)) {
    if (!next.state) next.state = 'Other Indian State';
  }

  // Employment type & mode
  if (/(contract|contractual|outsourced|honorarium|కాంట్రాక్ట్|అవుట్‌సోర్సింగ్)/i.test(t)) {
    next.employmentType = 'contractual_govt';
    next.employmentMode = 'contractual';
    if (!next.profession) {
      next.profession = 'govt_employee';
      next.professionLabel = 'Contractual Govt Staff';
    }
  } else if (/(ex-?serviceman|ex-?servicemen|army|navy|air\s*force|military|echs|మాజీ\s*సైనికు)/i.test(t)) {
    next.employmentType = 'defence_ex_serviceman';
    next.profession = 'defence_ex_serviceman';
    next.professionLabel = 'Defence Ex-Serviceman';
  } else if (/(central\s+gov|central\s+government|cghs|కేంద్ర\s+ప్రభుత్వ)/i.test(t)) {
    next.employmentType = 'central_govt';
    if (!next.profession) {
      next.profession = 'govt_employee';
      next.professionLabel = 'Central Govt Employee';
    }
  } else if (/(state\s+gov|state\s+government|ap\s+govt|ap\s+government|ehs|రాష్ట్ర\s+ప్రభుత్వ|ప్రభుత్వ\s+ఉద్యోగ|ప్రభుత్వ\s+ఉద్యోగి|govt\s+employee|government\s+employee|prabhutva\s+udyog)/i.test(t)) {
    next.employmentType = 'state_govt';
    if (!next.profession) {
      next.profession = 'govt_employee';
      next.professionLabel = 'State Govt Employee';
    }
  } else if (/(journalist|press|reporter|జర్నలిస్ట్|విలేకరి)/i.test(t)) {
    next.employmentType = 'journalist';
    next.profession = 'journalist';
    next.professionLabel = 'Working Journalist';
  } else if (/(esic|esi\b|factory|private\s+company|private\s+employee|private\s+job|mnc|corporate)/i.test(t)) {
    next.employmentType = 'private_formal';
    if (!next.profession) {
      next.profession = 'private_employee';
      next.professionLabel = 'Private Employee';
    }
  } else if (/(psu|public\s+sector)/i.test(t)) {
    next.employmentType = 'psu';
  } else if (/\bself[-\s]?employed\b/i.test(t)) {
    next.employmentType = 'self_employed';
    if (!next.profession) {
      next.profession = 'business_owner';
      next.professionLabel = 'Self-employed';
    }
  }

  if (/(retired|pensioner|pension|రిటైర్డ్|పెన్షనర్|పెన్షన్)/i.test(t)) {
    next.employmentMode = 'retired';
    if (!next.employmentType) next.employmentType = 'state_govt';
    if (!next.profession) {
      next.profession = 'retired_pensioner';
      next.professionLabel = 'Retired / Pensioner';
    }
  } else if (/(permanent|regular\s+employee|రెగ్యులర్)/i.test(t)) {
    next.employmentMode = 'permanent';
  }

  if (/(father|mother|parent|నాన్న|అమ్మ).*?(govt|government|employee|pension|retired|software|teacher|doctor|ప్రభుత్వ|ఉద్యోగ|పెన్షన్)|(govt|government|employee|pension|retired).*?(father|mother|parent)/i.test(t)) {
    next.employmentHolder = 'parent';
  } else if (/(spouse|husband|wife|భార్య|భర్త).*?(employee|working|software|govt|private|insurance)/i.test(t)) {
    next.employmentHolder = 'spouse';
  } else if (next.employmentType && next.patientRelationship === 'self') {
    next.employmentHolder = 'self';
  }

  const wageMatch = lower.match(/(?:salary|wage|earn(?:ing)?|జీతం|ఆదాయం)\s*(?:is|of|:)?\s*(?:rs\.?|₹)?\s*(\d{4,6})/);
  if (wageMatch) {
    const monthly = Number(wageMatch[1]);
    next.employeeMonthlyWageUnder21k = monthly <= 21000;
  }
  if (/(parent.*income.*(?:less|under|below).*9000|no\s+income\s+of\s+their\s+own|dependent\s+parents|wholly\s+dependent|ఆదాయం\s+లేదు)/i.test(t)) {
    next.parentMonthlyIncomeUnder9k = true;
  } else if (/(parent.*pension.*(15|20|25|30|40|50)000|parents\s+earn\s+above\s+9000)/i.test(t)) {
    next.parentMonthlyIncomeUnder9k = false;
  }

  if (/(white\s+ration|white\s+card|rice\s+card|వైట్\s*రేషన్|వైట్\s*కార్డు|తెల్ల\s*రేషన్|తెల్ల\s*కార్డు|రైస్\s*కార్డు|tella\s*card|ration\s*card\s*undi)/i.test(t)) {
    next.rationCard = 'white_rice';
    if (!next.incomeTier) next.incomeTier = 'under_5lakh';
  } else if (/(antyodaya|aay\b|అంత్యోదయ)/i.test(t)) {
    next.rationCard = 'aay';
    next.incomeTier = 'bpl_low';
  } else if (/\bapl\b/i.test(t)) {
    next.rationCard = 'apl';
  } else if (/(no\s+ration\s+card|రేషన్\s+కార్డు\s+లేదు)/i.test(t)) {
    next.rationCard = 'none';
  }

  if (/(below\s+1\.?25\s+lakh|under\s+1\s+lakh|bpl|indigent|very\s+poor|పేద)/i.test(t)) {
    next.incomeTier = 'bpl_low';
  } else if (/(under\s+5\s+lakh|below\s+5\s+lakh|less\s+than\s+5\s+lakh|5\s*లక్షల\s*లోపు)/i.test(t)) {
    next.incomeTier = 'under_5lakh';
  } else if (/(above\s+5\s+lakh|more\s+than\s+5\s+lakh|10\s+lakh|8\s+lakh|6\s+lakh|5\s*లక్షల\s*కంటే\s*ఎక్కువ)/i.test(t)) {
    next.incomeTier = 'above_5lakh';
  }

  const addCov = (tag) => {
    if (!next.existingCoverage.includes(tag)) next.existingCoverage.push(tag);
  };
  if (/\b(no\s+insurance|no\s+health\s+insurance|no\s+coverage|uninsured)\b|బీమా\s*లేదు|ఇన్సూరెన్స్\s*లేదు|insurance\s*లేదు|bima\s*ledu/i.test(t)) {
    next.existingCoverage = next.existingCoverage.filter((c) => c !== 'none');
    addCov('none');
  }
  if (/\behs\b/i.test(t)) addCov('ehs');
  if (/\bcghs\b/i.test(t)) addCov('cghs');
  if (/\besic?\b/i.test(t)) addCov('esic');
  if (/\bechs\b/i.test(t)) addCov('echs');
  if (/(pmjay|pm-jay|ayushman|vaya\s*vandana|ఆయుష్మాన్)/i.test(t)) addCov('pmjay');
  if (/(aarogyasri|arogyasri|ntr\s+vaidya|ఆరోగ్యశ్రీ)/i.test(t)) addCov('ntr_vaidya_seva');
  if (/(private\s+insurance|private\s+policy|star\s+health|hdfc\s+ergo|icici\s+lombard|mediclaim|family\s+floater|ప్రైవేట్\s*ఇన్సూరెన్స్)/i.test(t)) {
    next.existingCoverage = next.existingCoverage.filter((c) => c !== 'none');
    addCov('private');
  }
  if (/(employer\s+insurance|corporate\s+insurance|company\s+insurance|group\s+mediclaim|company\s+health\s+cover)/i.test(t)) {
    next.existingCoverage = next.existingCoverage.filter((c) => c !== 'none');
    addCov('employer');
  }

  if (/(life\s+insurance|jeevan\s+bima|term\s+insurance|\blic\b|pmjjby|జీవిత\s*బీమా)/i.test(t)) {
    next.bimaContext = 'life';
    addCov('life_or_accident_only');
  } else if (/(accident\s+insurance|personal\s+accident|pmsby|ప్రమాద\s*బీమా)/i.test(t)) {
    next.bimaContext = 'accident';
    addCov('life_or_accident_only');
  } else if (/(health\s+insurance|mediclaim|ఆరోగ్య\s*బీమా)/i.test(t)) {
    next.bimaContext = 'health';
  } else if (/\b(bima|beema)\b|బీమా/i.test(t) && !next.bimaContext) {
    next.bimaContext = 'ambiguous';
  }

  if (/(govt\s+hospital|government\s+hospital|public\s+hospital|ggh|svims|nims|aiims|ప్రభుత్వ\s+ఆసుపత్రి)/i.test(t)) {
    next.hospitalType = 'government';
  } else if (/(private\s+empaneled|network\s+hospital|empanelled)/i.test(t)) {
    next.hospitalType = 'private_empaneled';
  } else if (/(private\s+hospital|corporate\s+hospital|ప్రైవేట్\s+ఆసుపత్రి|ప్రైవేట్\s*హాస్పిటల్)/i.test(t)) {
    next.hospitalType = 'private_empaneled';
  } else if (/(non-?empaneled|non-?network)/i.test(t)) {
    next.hospitalType = 'private_non_empaneled';
  }

  if (/(empanel|accept\s+this|network\s+hospital|చెల్లుతుందా)/i.test(t)) next.askedAboutEmpanelment = true;
  if (/(reject|denied|reimburse|cashless|pre-?auth)/i.test(t)) next.askedAboutClaimRejection = true;
  if (/(both|together|simultaneous|overlap|choose\s+between|రెండూ)/i.test(t)) next.askedAboutOverlap = true;

  const detectedCard = parseHealthCardChoice(t);
  if (detectedCard && (!next.healthCardType || detectedCard !== 'unknown')) {
    next.healthCardType = detectedCard;
    if (detectedCard === 'pmjay' || detectedCard === 'vaya_vandana') addCov('pmjay');
    if (detectedCard === 'ntr_vaidya_seva') addCov('ntr_vaidya_seva');
    if (detectedCard === 'ap_ehs') addCov('ehs');
    if (detectedCard === 'cghs') addCov('cghs');
    if (detectedCard === 'esic') addCov('esic');
    if (detectedCard === 'echs') addCov('echs');
    if (detectedCard === 'employer_cover') addCov('employer');
    if (detectedCard === 'private_insurance') addCov('private');
  }
  const hasNegatedCardPhrase = /\b(?:no|don'?t\s+have|do\s+not\s+have|without)\s+(?:\w+\s+){0,2}(?:health|medical|abha|govt|government)?\s*card\b|కార్డు\s*లేదు/i.test(
    t
  );
  if (!hasNegatedCardPhrase && /(health\s*card|abha|హెల్త్\s*కార్డు|ఆభా)/i.test(t)) {
    next.healthCardGoal = true;
  }

  const intent = detectIntent(t, next, prevContext, pendingResult);
  const { _pendingField: _ignorePendingField, ...cleanContext } = next;
  const language = detectQueryLanguage(t, prevContext.language);
  cleanContext.language = language;

  return {
    context: cleanContext,
    intent,
    language,
    answeredPendingField: pendingResult.matchedPending ? (pendingQuestion?.field || prevContext._lastAskedField || null) : null,
    clarificationNeeded: pendingResult.clarificationNeeded || null,
  };
}

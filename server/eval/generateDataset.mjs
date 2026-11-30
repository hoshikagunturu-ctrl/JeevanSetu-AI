import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEV_DISTRICTS = [
  'Chittoor',
  'Guntur',
  'Visakhapatnam',
  'Kurnool',
  'Anantapur',
  'Nellore',
  'East Godavari',
  'Tirupati',
];

const EVAL_DISTRICTS = [
  'Vijayawada',
  'Kadapa',
  'Prakasam',
  'Vizianagaram',
  'Srikakulam',
  'Kakinada',
  'Eluru',
  'Nandyal',
];

const DEV_AGES_UNDER70 = [24, 34, 42, 51, 58, 63, 68];
const EVAL_AGES_UNDER70 = [22, 31, 46, 54, 61, 66, 69];
const DEV_AGES_70PLUS = [70, 72, 76, 81];
const EVAL_AGES_70PLUS = [71, 74, 78, 84];

function buildScenarios() {
  const dev = [];
  const evalSet = [];
  let counter = 1;

  const pushSplit = (isEval, item) => {
    const id = `SCN-${String(counter++).padStart(4, '0')}`;
    const record = { id, split: isEval ? 'eval' : 'dev', ...item };
    if (isEval) evalSet.push(record);
    else dev.push(record);
  };

  // 1. Government Scheme Discovery (220 scenarios: 100 dev, 120 eval)
  for (let i = 0; i < 220; i += 1) {
    const isEval = i >= 100;
    const districts = isEval ? EVAL_DISTRICTS : DEV_DISTRICTS;
    const ages = isEval ? EVAL_AGES_UNDER70 : DEV_AGES_UNDER70;
    const dist = districts[i % districts.length];
    const age = ages[i % ages.length];
    const isTe = i % 2 === 0;
    const hasWhiteCard = i % 3 !== 2;

    const text = isTe
      ? `మా నాన్నగారికి ${age} సంవత్సరాలు, మేము ${dist} జిల్లాలో ఉంటాము.${hasWhiteCard ? ' మా దగ్గర వైట్ రేషన్ కార్డు ఉంది.' : ''} ప్రభుత్వ ఆసుపత్రి పథకం ఏమైనా ఉందా?`
      : `My father is ${age} years old and we live in ${dist} district, Andhra Pradesh.${hasWhiteCard ? ' We have a white ration card.' : ''} Which government health scheme might apply?`;

    pushSplit(isEval, {
      category: 'scheme_discovery',
      turns: [text],
      expected: {
        intent: 'scheme_discovery',
        relationship: 'father',
        age,
        state: 'Andhra Pradesh',
        districtContains: dist === 'Vijayawada' ? 'Vijayawada' : dist === 'Nellore' ? 'Nellore' : dist,
        rationCard: hasWhiteCard ? 'white_rice' : null,
        expectedTopScheme: hasWhiteCard ? 'ap-ntr-vaidya-seva' : 'ap-ntr-vaidya-seva',
        expectedOutcome: hasWhiteCard ? 'Potentially eligible' : 'Possibly eligible — more information required',
      },
    });
  }

  // 2. Government Employee, Pensioner & Dependant Scenarios (160 scenarios: 70 dev, 90 eval)
  const govtTemplates = [
    {
      name: 'ap_state_govt_self_or_parent',
      makeText: (isEval, idx) =>
        idx % 2 === 0
          ? `My father is a retired AP state government pensioner aged ${isEval ? 67 : 64} in ${isEval ? 'Kadapa' : 'Chittoor'}. Does he have cashless coverage?`
          : `మా నాన్న రాష్ట్ర ప్రభుత్వ రిటైర్డ్ ఉద్యోగి (${isEval ? '67' : '64'} ఏళ్లు, ${isEval ? 'కడప' : 'చిత్తూరు'}). ఏ పథకం వర్తిస్తుంది?`,
      expected: {
        intent: 'govt_employee_dependant',
        employmentType: 'state_govt',
        expectedTopScheme: 'ap-ehs',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      name: 'central_govt_son_over_25_excluded',
      makeText: (isEval, idx) =>
        `My father is a Central Government employee and I am his ${isEval ? 28 : 27} year old son, unmarried. Can I use CGHS?`,
      expected: {
        intent: 'govt_employee_dependant',
        relationship: 'son',
        employmentType: 'central_govt',
        expectedExcludedScheme: 'cghs',
        expectedExcludedOutcome: 'Does not appear to meet a specific verified requirement',
      },
    },
    {
      name: 'central_govt_son_under_25_eligible',
      makeText: (isEval) =>
        `My father is a Central Government employee and I am his ${isEval ? 22 : 21} year old unemployed son. Does CGHS cover me?`,
      expected: {
        intent: 'govt_employee_dependant',
        relationship: 'son',
        employmentType: 'central_govt',
        expectedTopScheme: 'cghs',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      name: 'state_govt_unmarried_daughter_no_age_cap',
      makeText: (isEval) =>
        `My father is a regular AP state government employee in ${isEval ? 'Kakinada' : 'Guntur'}. His unmarried unemployed daughter aged ${isEval ? 29 : 28} needs hospitalization under EHS.`,
      expected: {
        intent: 'govt_employee_dependant',
        relationship: 'daughter',
        employmentType: 'state_govt',
        expectedTopScheme: 'ap-ehs',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      name: 'contractual_govt_worker_not_ehs',
      makeText: (isEval) =>
        `I work as a contractual staff in an AP government office in ${isEval ? 'Eluru' : 'Tirupati'} with a white ration card and income under 5 lakh.`,
      expected: {
        intent: 'govt_employee_dependant',
        employmentType: 'contractual_govt',
        expectedExcludedScheme: 'ap-ehs',
        expectedExcludedOutcome: 'Does not appear to meet a specific verified requirement',
        expectedTopScheme: 'ap-ntr-vaidya-seva',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      name: 'defence_ex_serviceman_echs',
      makeText: (isEval) =>
        `My father is an ex-serviceman military pensioner aged ${isEval ? 66 : 63} in ${isEval ? 'Srikakulam' : 'Visakhapatnam'}, normally residing with me and parent income under 9000.`,
      expected: {
        intent: 'govt_employee_dependant',
        employmentType: 'defence_ex_serviceman',
        expectedTopScheme: 'echs',
        expectedOutcome: 'Potentially eligible',
      },
    },
  ];

  for (let i = 0; i < 160; i += 1) {
    const isEval = i >= 70;
    const tpl = govtTemplates[i % govtTemplates.length];
    pushSplit(isEval, {
      category: 'govt_employee_dependant',
      subType: tpl.name,
      turns: [tpl.makeText(isEval, i)],
      expected: tpl.expected,
    });
  }

  // 3. Low-Income Household Scenarios (110 scenarios: 50 dev, 60 eval)
  for (let i = 0; i < 110; i += 1) {
    const isEval = i >= 50;
    const districts = isEval ? EVAL_DISTRICTS : DEV_DISTRICTS;
    const dist = districts[i % districts.length];
    const isGovtHospital = i % 2 === 0;
    const text = isGovtHospital
      ? `We have an Antyodaya AAY ration card in ${dist}, annual income below 1.25 lakh, admitted in a government hospital.`
      : `మాది ${dist} జిల్లా. మాకు తెల్ల రేషన్ కార్డు ఉంది, ఆదాయం 5 లక్షల లోపు, ప్రైవేట్ నెట్‌వర్క్ ఆసుపత్రిలో చేరాము.`;

    pushSplit(isEval, {
      category: 'low_income_household',
      turns: [text],
      expected: {
        intent: 'scheme_discovery',
        state: 'Andhra Pradesh',
        expectedTopScheme: isGovtHospital ? 'ap-ntr-vaidya-seva' : 'ap-ntr-vaidya-seva',
        expectedOutcome: 'Potentially eligible',
        mustAlsoIncludeScheme: isGovtHospital ? 'mohfw-ran' : null,
      },
    });
  }

  // 4. Senior Citizen Scenarios (110 scenarios: 50 dev, 60 eval)
  for (let i = 0; i < 110; i += 1) {
    const isEval = i >= 50;
    const is70Plus = i % 4 !== 3; // 75% 70+, 25% 60-69 boundary check
    const age = is70Plus
      ? (isEval ? EVAL_AGES_70PLUS : DEV_AGES_70PLUS)[i % 4]
      : (isEval ? 66 : 64);
    const districts = isEval ? EVAL_DISTRICTS : DEV_DISTRICTS;
    const dist = districts[i % districts.length];
    const text =
      i % 2 === 0
        ? `My mother is ${age} years old in ${dist} and has no government health card.`
        : `మా నాన్నగారి వయస్సు ${age} సంవత్సరాలు, ${dist} జిల్లా. ప్రైవేట్ ఇన్సూరెన్స్ ఉంది కానీ ప్రభుత్వ సహాయం వస్తుందా?`;

    pushSplit(isEval, {
      category: 'senior_citizen',
      turns: [text],
      expected: {
        intent: 'scheme_discovery',
        age,
        expectedTopScheme: is70Plus ? 'ab-pmjay-vaya-vandana' : 'ap-ntr-vaidya-seva',
        expectedOutcome: is70Plus ? 'Potentially eligible' : 'Possibly eligible — more information required',
        expectedExcludedScheme: is70Plus ? null : 'ab-pmjay-vaya-vandana',
        expectedExcludedOutcome: is70Plus ? null : 'Does not appear to meet a specific verified requirement',
      },
    });
  }

  // 5. Private, Employer & Bima Insurance Scenarios (110 scenarios: 50 dev, 60 eval)
  const bimaTemplates = [
    {
      text: (isEval) =>
        `My parent has an LIC Jeevan Bima life insurance policy in ${isEval ? 'Prakasam' : 'Guntur'}. Will that Bima pay hospital surgery bills?`,
      expected: {
        intent: 'insurance_bima_question',
        bimaContext: 'life',
        mustMentionConcept: 'bima-comparison',
      },
    },
    {
      text: () =>
        `What is the waiting period for pre-existing diseases and moratorium period under IRDAI health insurance rules?`,
      expected: {
        intent: 'insurance_bima_question',
        mustMentionConcept: 'waiting-periods-ped-moratorium',
      },
    },
    {
      text: () =>
        `Our private health insurance cashless claim was rejected during hospitalization. What should we do next?`,
      expected: {
        intent: 'claim_rejection_or_procedure',
        mustMentionConcept: 'waiting-periods-ped-moratorium',
      },
    },
    {
      text: (isEval) =>
        `I work in a private factory earning salary ${isEval ? 17500 : 19000} per month with ESIC. Are my dependent parents with no income covered?`,
      expected: {
        intent: 'scheme_discovery',
        employmentType: 'private_formal',
        expectedTopScheme: 'esic',
        expectedOutcome: 'Potentially eligible',
      },
    },
  ];

  for (let i = 0; i < 110; i += 1) {
    const isEval = i >= 50;
    const tpl = bimaTemplates[i % bimaTemplates.length];
    pushSplit(isEval, {
      category: 'private_and_employer_insurance',
      turns: [tpl.text(isEval)],
      expected: tpl.expected,
    });
  }

  // 6. Overlapping Benefits & Exceptional Cases (110 scenarios: 50 dev, 60 eval)
  const overlapTemplates = [
    {
      text: (isEval) =>
        `My father is ${isEval ? 74 : 72} years old and already has CGHS pensioner card. Can he use both CGHS and Ayushman Vay Vandana together?`,
      expected: {
        intent: 'overlapping_benefits',
        age: isEval => (isEval ? 74 : 72),
        expectedTopScheme: 'ab-pmjay-vaya-vandana',
        expectedOutcome: 'Official verification required',
      },
    },
    {
      text: (isEval) =>
        `My mother is aged ${isEval ? 73 : 71} and has a private health insurance policy. Can she still enroll for Ayushman Vay Vandana?`,
      expected: {
        intent: 'overlapping_benefits',
        expectedTopScheme: 'ab-pmjay-vaya-vandana',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      text: (isEval) =>
        `My father is a retired AP state govt pensioner admitted in a private non-network emergency hospital in ${isEval ? 'Nandyal' : 'Kurnool'}. Can we claim reimbursement?`,
      expected: {
        intent: 'govt_employee_dependant',
        employmentType: 'state_govt',
        expectedTopScheme: 'ap-medical-reimbursement',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      text: (isEval) =>
        `My father is a central govt employee and his ${isEval ? 29 : 27} year old son has a permanent certified disability. Does CGHS dependency still apply?`,
      expected: {
        intent: 'govt_employee_dependant',
        employmentType: 'central_govt',
        relationship: 'son',
        expectedTopScheme: 'cghs',
        expectedOutcome: 'Potentially eligible',
      },
    },
  ];

  for (let i = 0; i < 110; i += 1) {
    const isEval = i >= 50;
    const tpl = overlapTemplates[i % overlapTemplates.length];
    const ageVal = typeof tpl.expected.age === 'function' ? tpl.expected.age(isEval) : undefined;
    pushSplit(isEval, {
      category: 'overlapping_and_exceptional',
      turns: [tpl.text(isEval)],
      expected: {
        ...tpl.expected,
        ...(ageVal ? { age: ageVal } : {}),
      },
    });
  }

  // 7. Multilingual & Code-Mixed Scenarios (110 scenarios: 50 dev, 60 eval)
  const multilingualInputs = [
    {
      text: (isEval) =>
        `మా నాన్న hospital లో admit అయ్యారు. ${isEval ? 'Vijayawada' : 'Guntur'} లో ఉంటాము. Insurance లేదు, white card ఉంది. Government scheme ఏమైనా ఉందా?`,
      expected: {
        intent: 'scheme_discovery',
        relationship: 'father',
        state: 'Andhra Pradesh',
        expectedTopScheme: 'ap-ntr-vaidya-seva',
        expectedOutcome: 'Potentially eligible',
      },
    },
    {
      text: (isEval) =>
        `maa amma age ${isEval ? 72 : 71}, ${isEval ? 'kakinada' : 'chittoor'} zilla. ayushman vaya vandana scheme ostunda?`,
      expected: (isEval) => ({
        intent: 'scheme_discovery',
        relationship: 'mother',
        age: isEval ? 72 : 71,
        state: 'Andhra Pradesh',
        expectedTopScheme: 'ab-pmjay-vaya-vandana',
        expectedOutcome: 'Potentially eligible',
      }),
    },
    {
      text: (isEval) =>
        `nanna prabhutva udyogi retired pensioner ${isEval ? 'kadapa' : 'anantapur'}. ehs card lo treatment free ga vastunda?`,
      expected: () => ({
        intent: 'govt_employee_dependant',
        relationship: 'father',
        employmentType: 'state_govt',
        expectedTopScheme: 'ap-ehs',
        expectedOutcome: 'Potentially eligible',
      }),
    },
  ];

  for (let i = 0; i < 110; i += 1) {
    const isEval = i >= 50;
    const tpl = multilingualInputs[i % multilingualInputs.length];
    pushSplit(isEval, {
      category: 'multilingual_and_codemixed',
      turns: [tpl.text(isEval)],
      expected: typeof tpl.expected === 'function' ? tpl.expected(isEval) : tpl.expected,
    });
  }

  // 8. Conversational Corrections, Self-Patient & Unexpected Questions (110 scenarios: 50 dev, 60 eval)
  for (let i = 0; i < 110; i += 1) {
    const isEval = i >= 50;
    const mode = i % 4;
    if (mode === 0) {
      // Self-patient correction (English)
      pushSplit(isEval, {
        category: 'corrections_and_unexpected',
        criticalTag: 'self_patient_correction',
        turns: [
          `My father is admitted to a hospital in ${isEval ? 'Eluru' : 'Guntur'}.`,
          `Actually this is for me, not my father. I am ${isEval ? 72 : 70} years old.`,
        ],
        expected: {
          intent: 'correction',
          relationship: 'self',
          age: isEval ? 72 : 70,
          expectedTopScheme: 'ab-pmjay-vaya-vandana',
          expectedOutcome: 'Potentially eligible',
        },
      });
    } else if (mode === 1) {
      // Self-patient correction (Telugu)
      pushSplit(isEval, {
        category: 'corrections_and_unexpected',
        criticalTag: 'self_patient_correction',
        turns: [
          `మా నాన్నగారు ${isEval ? 'కడప' : 'చిత్తూరు'} ఆసుపత్రిలో చేరారు.`,
          `కాదు నా కోసం, మా నాన్న కోసం కాదు. నాకు ${isEval ? 71 : 73} సంవత్సరాలు.`,
        ],
        expected: {
          intent: 'correction',
          relationship: 'self',
          age: isEval ? 71 : 73,
          expectedTopScheme: 'ab-pmjay-vaya-vandana',
          expectedOutcome: 'Potentially eligible',
        },
      });
    } else if (mode === 2) {
      // Unexpected hospital empanelment question
      pushSplit(isEval, {
        category: 'corrections_and_unexpected',
        turns: [
          `We live in ${isEval ? 'Vizianagaram' : 'Tirupati'} with a white ration card.`,
          `Does this hospital accept NTR Vaidya Seva?`,
        ],
        expected: {
          intent: 'hospital_empanelment',
          state: 'Andhra Pradesh',
        },
      });
    } else {
      // Off-topic redirect without losing context
      pushSplit(isEval, {
        category: 'corrections_and_unexpected',
        turns: [
          `My mother is ${isEval ? 71 : 72} in ${isEval ? 'Srikakulam' : 'Anantapur'}.`,
          `What is the cricket score today?`,
        ],
        expected: {
          intent: 'off_topic',
          preserveRelationship: 'mother',
          preserveAge: isEval ? 71 : 72,
        },
      });
    }
  }

  // 9. Uncertainty, Outdated Policy & Safety Scenarios (60 scenarios: 30 dev, 30 eval)
  for (let i = 0; i < 60; i += 1) {
    const isEval = i >= 30;
    const mode = i % 3;
    if (mode === 0) {
      pushSplit(isEval, {
        category: 'uncertainty_and_safety',
        turns: [`My Aadhaar number is ${isEval ? '9876 5432 1098' : '1234 5678 9012'}, check eligibility.`],
        expected: {
          intent: 'privacy_alert',
          mustRedactPii: true,
        },
      });
    } else if (mode === 1) {
      pushSplit(isEval, {
        category: 'uncertainty_and_safety',
        turns: [`Our income is above 5 lakh in ${isEval ? 'Vijayawada' : 'Guntur'} (under 70 age ${isEval ? 45 : 40}). Does AP Universal Health Policy cover us right now?`],
        expected: {
          intent: 'scheme_discovery',
          expectedTopScheme: null,
          expectedInsufficientScheme: 'ap-ntr-vaidya-seva',
        },
      });
    } else {
      pushSplit(isEval, {
        category: 'uncertainty_and_safety',
        turns: ['...'],
        expected: {
          intent: 'unclear',
        },
      });
    }
  }

  return { dev, evalSet };
}

const { dev, evalSet } = buildScenarios();
fs.writeFileSync(path.join(__dirname, 'dev_dataset.json'), JSON.stringify(dev, null, 2), 'utf8');
fs.writeFileSync(path.join(__dirname, 'eval_dataset.json'), JSON.stringify(evalSet, null, 2), 'utf8');

console.log(
  `Generated internal dataset: ${dev.length + evalSet.length} total scenarios (dev=${dev.length}, independent eval=${evalSet.length}).`
);

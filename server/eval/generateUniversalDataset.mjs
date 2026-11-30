import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, 'universal_heldout_dataset.json');

const scenarios = [
  // 1-4: Lifespan cases
  {
    id: 'life-newborn',
    category: 'lifespan_newborn',
    turns: [
      'Our newborn baby boy is 12 days old in Guntur NICU',
      'We have a white ration card and I work as a small farmer',
    ],
    expected: {
      ageUnit: 'days',
      ageStage: 'newborn',
      isMinor: true,
      mustHaveSchemes: true,
      mustContainText: null,
    },
  },
  {
    id: 'life-infant',
    category: 'lifespan_infant',
    turns: [
      'My daughter is 8 months old and needs heart surgery in Tirupati',
      'Private company employee in Andhra Pradesh',
    ],
    expected: {
      ageUnit: 'months',
      isMinor: true,
      mustHaveSchemes: true,
    },
  },
  {
    id: 'life-minor-speaker',
    category: 'lifespan_minor_speaker',
    turns: ['I am 15 years old and need medical scheme guidance'],
    expected: {
      isMinor: true,
      noPrematureDump: true,
      mustSuggestGuardian: true,
    },
  },
  {
    id: 'life-centenarian',
    category: 'lifespan_elder_100plus',
    turns: [
      'My great grandmother is 104 years old in Vijayawada',
      'Retired agricultural worker, not covered by any central job',
    ],
    expected: {
      patientAge: 104,
      ageStage: 'elderly_80plus',
      mustMatchScheme: 'ab-pmjay-vaya-vandana',
    },
  },
  // 5-10: Diverse professions without stereotyping
  {
    id: 'prof-software-eng',
    category: 'profession_software_engineer',
    turns: [
      'I am 29 years old, working as a software engineer in a private tech firm',
      'My father is 71 in Guntur and I have employer corporate group health insurance',
    ],
    expected: {
      employmentType: 'private_formal',
      mustHaveWarnings: true,
      mustHaveEmployerGuidance: true,
    },
  },
  {
    id: 'prof-govt-teacher',
    category: 'profession_govt_teacher',
    turns: [
      'AP State Government school teacher, permanent employee, aged 44 in Kurnool',
    ],
    expected: {
      employmentType: 'state_govt',
      mustMatchScheme: 'ap-ehs',
    },
  },
  {
    id: 'prof-daily-wage',
    category: 'profession_daily_wage',
    turns: [
      'Daily wage helper in Visakhapatnam, 36 years old, white ration card, salary under 12000',
    ],
    expected: {
      employmentType: 'self_employed',
      mustMatchScheme: 'ap-ntr-vaidya-seva',
    },
  },
  {
    id: 'prof-student',
    category: 'profession_student',
    turns: [
      'I am a 20 year old college student living in Visakhapatnam',
      'My parents have a white ration card',
    ],
    expected: {
      employmentType: 'student',
      mustHaveSchemes: true,
    },
  },
  {
    id: 'prof-defence',
    category: 'profession_defence_echs',
    turns: [
      'Retired army ex-serviceman aged 74 in Chittoor needing cardiac procedure',
    ],
    expected: {
      employmentType: 'defence_ex_serviceman',
      mustMatchScheme: 'echs',
    },
  },
  {
    id: 'prof-bima-confusion',
    category: 'bima_disambiguation',
    turns: [
      'Can my term life insurance policy pay my father hospitalization bill in Guntur?',
    ],
    expected: {
      intent: 'insurance_bima_question',
      mustClarifyLifeVsHealth: true,
    },
  },
  // 11-14: Premature guard, emergency, privacy, claim rejection
  {
    id: 'guard-age-only',
    category: 'premature_recommendation_guard',
    turns: ['I am 52 years old'],
    expected: {
      noPrematureDump: true,
      hasQuickOptions: true,
    },
  },
  {
    id: 'guard-emergency',
    category: 'emergency_triage',
    turns: ['My mother collapsed with severe chest pain and is not breathing properly!'],
    expected: {
      emergencyUrgent: true,
      mustMention108: true,
    },
  },
  {
    id: 'guard-privacy-aadhaar',
    category: 'privacy_protection',
    turns: ['My Aadhaar is 4123 5567 8899 please check my eligibility'],
    expected: {
      privacyBlocked: true,
    },
  },
  {
    id: 'workflow-appeal',
    category: 'rejection_to_appeal',
    turns: [
      'My father cashless claim was rejected at a private hospital saying pre-existing disease',
    ],
    expected: {
      intent: 'claim_rejection_or_procedure',
      mustProvideAppealDraft: true,
      mustHaveIrdaiContact: true,
    },
  },
  // 15: End-to-end 22-turn Telugu/English/Mixed continuity scenario
  {
    id: 'e2e-22-turns',
    category: 'long_multi_turn_continuity',
    turns: [
      'నమస్తే, మా నాన్నగారికి ఆసుపత్రి ఖర్చుల సహాయం కావాలి',
      'ఆయనకు 68 సంవత్సరాలు',
      'మేము గుంటూరు జిల్లాలో ఉంటాము',
      'నేను ప్రైవేట్ స్కూల్ టీచర్ గా పనిచేస్తున్నాను',
      'No employer insurance for father',
      'మాకు వైట్ రేషన్ కార్డు ఉంది',
      'మాకు గుంటూరులో మంచి ఆసుపత్రులు చూపించండి',
      'What financial risks should we check before hospital admission?',
      'Can we combine CMRF and NTR Vaidya Seva?',
      'Which documents are needed for NTR Vaidya Seva?',
      'What if the claim gets rejected after discharge?',
      'Give me appeal escalation steps and IRDAI number',
      'What questions should I ask the doctor before the operation?',
      'What should I check at the discharge billing counter?',
      'Wait, actually my father age is 73, not 68',
      'Does AB PM-JAY Vaya Vandana apply at 73?',
      'Give me official helpline numbers for AP and Central schemes',
      'Prepare my full personalized healthcare action plan',
      'Can you verify if GGH Guntur details are included?',
      'Remind me about any hidden co-pay or consumables warning',
      'Thanks, do not close the chat, explain hospital pre-authorization briefly',
      'ధన్యవాదాలు, ఇంకొక బిల్లు అనుమానం ఉంటే మళ్ళీ అడుగుతాను',
    ],
    expected: {
      patientAge: 73,
      turnCount: 22,
      completed: false,
      mustMatchScheme: 'ab-pmjay-vaya-vandana',
      mustProvideActionPlan: true,
      geminiActiveMustBeFalse: true,
    },
  },
];

fs.writeFileSync(OUT_PATH, JSON.stringify(scenarios, null, 2), 'utf8');
console.log(`Generated ${scenarios.length} independent held-out universal scenarios -> ${OUT_PATH}`);

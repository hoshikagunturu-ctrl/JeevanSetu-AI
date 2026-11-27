import type { SampleScheme } from '../types';

export interface AidFormState {
  state: string;
  ageCategory: string;
  rationCard: string;
  existingCoverage: string;
  hospitalType: string;
}

export const STATE_OPTIONS = [
  'Telangana (Sample)',
  'Andhra Pradesh (Sample)',
  'Maharashtra (Sample)',
  'Karnataka (Sample)',
  'Tamil Nadu (Sample)',
  'Uttar Pradesh (Sample)',
  'Other Indian State (Sample)',
];

export const AGE_OPTIONS = [
  'Child / Minor (Under 18)',
  'Adult (18–59 years)',
  'Senior Citizen (60+ years)',
];

export const RATION_CARD_OPTIONS = [
  'Priority / White / BPL Card',
  'Antyodaya (AAY) Card',
  'Above Poverty Line (APL) / General',
  'No Ration Card / Unsure',
];

export const COVERAGE_OPTIONS = [
  'No active health insurance',
  'Employer / ESIC coverage',
  'Private family health policy',
  'Unsure of existing coverage',
];

export const HOSPITAL_TYPE_OPTIONS = [
  'Government / Public Hospital',
  'Private Empaneled Hospital',
  'Private Non-Empaneled Hospital',
  'Charitable / Trust Hospital',
];

export function getIllustrativeSchemes(form: AidFormState): SampleScheme[] {
  const isPriorityCard =
    form.rationCard.includes('Priority') || form.rationCard.includes('Antyodaya');
  const isSenior = form.ageCategory.includes('Senior');
  const isTelanganaOrAP =
    form.state.includes('Telangana') || form.state.includes('Andhra Pradesh');

  const schemes: SampleScheme[] = [
    {
      id: 'scheme-central-demo',
      name: 'National Family Health Protection (Sample Model)',
      localName: 'ఆయుష్మాన్ / కేంద్ర ఆరోగ్య సహాయ నమూనా (Demo)',
      scope: 'Illustrative Central Assistance Pattern',
      relevanceLabel: isPriorityCard || isSenior
        ? 'High Match (Illustrative)'
        : 'Verify Locally (Illustrative)',
      summary:
        'Demonstrates how secondary and tertiary hospitalization coverage is typically checked at empaneled facilities based on household socio-economic records or senior citizen criteria.',
      indicativeCoverage: 'Illustrative sample cap: up to ₹5,00,000 / family / year',
      documentsNeeded: [
        'Household ration card or family entitlement slip',
        'Hospital admission recommendation note',
        'Official verification at the Ayushman / Arogyamitra helpdesk',
      ],
      accent: 'sunset',
    },
    {
      id: 'scheme-state-demo',
      name: isTelanganaOrAP
        ? 'State Aarogya Assurance Programme (Sample Model)'
        : 'State Health Assurance Programme (Sample Model)',
      localName: isTelanganaOrAP ? 'రాష్ట్ర ఆరోగ్యశ్రీ నమూనా (Demo)' : 'राज्य स्वास्थ्य सहायता (Demo)',
      scope: `${form.state.replace(' (Sample)', '')} — Illustrative Regional Flow`,
      relevanceLabel: isPriorityCard
        ? 'High Match (Illustrative)'
        : 'Possible Match (Illustrative)',
      summary:
        'Illustrates state-level cashless surgical and inpatient care pathways commonly coordinated through dedicated hospital welfare coordinators.',
      indicativeCoverage: 'Illustrative sample package coverage varies by procedure code',
      documentsNeeded: [
        'State residence / food security card',
        'Preliminary clinical estimate from treating unit',
        'Referral or empanelment confirmation at hospital desk',
      ],
      accent: 'indigo',
    },
    {
      id: 'scheme-relief-demo',
      name: 'Hospital Charitable & Relief Fund Guidance (Sample)',
      scope: 'Institutional / Discretionary Support Pattern',
      relevanceLabel: form.hospitalType.includes('Charitable') || form.existingCoverage.includes('No active')
        ? 'Possible Match (Illustrative)'
        : 'Verify Locally (Illustrative)',
      summary:
        'Shows how families facing high out-of-pocket expenses can inquire about medical social worker desks, state chief minister relief funds, or trust concessions.',
      indicativeCoverage: 'Case-by-case administrative assessment (illustrative)',
      documentsNeeded: [
        'Itemized hospital cost estimate',
        'Income certificate from local revenue office',
        'Medical social worker application form at hospital',
      ],
      accent: 'compassion',
    },
  ];

  return schemes;
}

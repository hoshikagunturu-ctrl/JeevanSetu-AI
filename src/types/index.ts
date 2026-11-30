export type SupportedLanguage = 'en' | 'te' | 'hi';

export type AssistantLanguage = 'te' | 'en';
export type SttLanguageHint = 'te-IN' | 'en-IN' | 'unknown';

export type VoiceState =
  | 'ready'
  | 'requesting-permission'
  | 'listening'
  | 'processing-audio'
  | 'understanding'
  | 'processing'
  | 'preparing'
  | 'speaking'
  | 'completed'
  | 'error';

export type EligibilityOutcome =
  | 'Potentially eligible'
  | 'Possibly eligible — more information required'
  | 'Does not appear to meet a specific verified requirement'
  | 'Official verification required'
  | 'Insufficient or outdated scheme information';

export interface ExtractedContext {
  language: AssistantLanguage;
  patientRelationship: string | null;
  patientAge: number | null;
  patientAgeDetails?: {
    value: number;
    unit: 'days' | 'months' | 'years';
    ageInYears: number;
    displayLabel: string;
    stage: string | null;
  } | null;
  patientAgeDisplay?: string | null;
  speakerAge?: number | null;
  isMinor?: boolean | null;
  patientGender: string | null;
  patientMaritalStatus: string | null;
  patientEarning: boolean | null;
  educationalStatus?: string | null;
  profession?: string | null;
  professionLabel?: string | null;
  parentMonthlyIncomeUnder9k: boolean | null;
  state: string | null;
  district: string | null;
  employmentType: string | null;
  employmentHolder: string | null;
  employmentMode: string | null;
  employeeMonthlyWageUnder21k: boolean | null;
  incomeTier: string | null;
  rationCard: string | null;
  existingCoverage: string[];
  hospitalType: string | null;
  disabilityDisclosed: boolean | null;
  bimaContext: string | null;
  urgentMedicalSituation?: boolean;
  emergencyUrgent?: boolean;
  medicalContext?: string | null;
  claimRejected?: boolean;
  hasHospitalBill?: boolean;
  employerProvidesHealthBenefit?: boolean | null;
  employerNameOrSector?: string | null;
  skippedFields?: string[];
}

export interface QuickOption {
  id: string;
  label: string;
  teluguLabel?: string;
  value: string;
}

export interface SmartSuggestion {
  id: string;
  label: string;
  teluguLabel?: string;
  displayLabel: string;
  workflow: string;
  prompt: string;
}

export interface FinancialWarning {
  id: string;
  severity: 'info' | 'caution' | 'high';
  kind: string;
  title: string;
  teluguTitle?: string;
  reason: string;
  action: string;
}

export interface AidStackLayer {
  priority: number;
  category: string;
  title: string;
  coexistenceNote: string;
  nextStep: string;
}

export interface AidStackerPayload {
  layers: AidStackLayer[];
  rulesAndWarnings: string[];
  nonSummingPolicy?: string;
}

export interface OfficialContact {
  id: string;
  category: string;
  organization: string;
  name?: string;
  teluguName?: string;
  jurisdiction?: string;
  phone?: string;
  alternatePhone?: string;
  helplineNumbers?: string[];
  email?: string | null;
  website: string;
  supportPortal?: string;
  officialUrl?: string;
  portalName?: string;
  hours?: string;
  officeHours?: string;
  purpose: string;
  notes?: string;
  directionsUrl?: string;
  lastVerifiedDate?: string;
}

export interface OfficialContactsPayload {
  lastVerifiedDate?: string;
  contacts: OfficialContact[];
  employerGuidance?: {
    title: string;
    steps: string[];
  } | null;
}

export interface HospitalOption {
  id: string;
  name: string;
  city: string;
  district: string;
  state: string;
  type: string;
  address?: string;
  phone?: string;
  contactPhone?: string;
  website: string;
  officialWebsite?: string;
  directionsUrl: string;
  googleMapsUrl?: string;
  schemeSupportNotes?: string;
  empanelmentVerificationUrl?: string;
  empanelmentVerificationNote?: string;
  acceptedProgramsLikely?: string[];
  lastVerifiedDate?: string;
}

export interface HospitalNavigationPayload {
  lastVerifiedDate: string;
  hospitals: HospitalOption[];
  empanelmentVerificationNote: string;
  cashlessChecklist: string[];
}

export interface AppealGuidance {
  commonCauses: string[];
  missingDocChecklist: string[];
  escalationPath: string[];
  editableAppealDraft: string;
}

export interface DischargeChecklistPayload {
  title: string;
  teluguTitle?: string;
  items: string[];
}

export interface DoctorPrepPayload {
  title: string;
  teluguTitle?: string;
  questions: string[];
}

export interface PersonalizedActionPlan {
  title: string;
  generatedAt: string;
  disclaimer: string;
  sections: {
    userSummary: string;
    confirmedFacts: string[];
    assumptions: string[];
    unresolvedQuestions: string[];
    shortlistedSchemes: {
      schemeId: string;
      officialName: string;
      teluguName: string;
      outcome: string;
      coverageLimits: string;
      nextAction: string;
      officialSourceUrls: string[];
    }[];
    financialStackOrder: string[];
    financialWarnings: {
      title: string;
      severity: string;
      reason: string;
      action: string;
    }[];
    hospitalGuidance: {
      empanelmentNote: string;
      hospitals: {
        name: string;
        city: string;
        type: string;
        contactPhone: string;
        officialWebsite: string;
        googleMapsUrl: string;
      }[];
      cashlessChecklist: string[];
    };
    documentChecklist: string[];
    billReviewSummary: unknown;
    dischargeAndBillingQuestions: string[];
    appealAndEscalationSteps: string[];
    officialContacts: {
      name: string;
      helplineNumbers: string[];
      officialUrl: string;
      officeHours: string;
    }[];
    immediateNext24Hours: string[];
  };
}

export type BillFindingLevel = 'RED' | 'AMBER' | 'GREEN';

export interface BillAnalysisFinding {
  id: string;
  itemId?: string | null;
  level: 'RED' | 'AMBER';
  confirmed: boolean;
  type: string;
  severity: 'info' | 'caution' | 'high';
  description: string;
  amount: number;
  discrepancyAmount: number;
  detectedEn: string;
  detectedTe: string;
  whyAttentionEn: string;
  whyAttentionTe: string;
  calculationNote: string;
  missingInfo: string;
  askHospitalEn: string;
  askHospitalTe: string;
  department: string;
  noteEn: string;
  noteTe: string;
}

export interface AnalyzedBillItem {
  id?: string;
  description: string;
  category: string;
  quantity: number;
  unitPrice: number;
  unitAmount?: number;
  billedAmount: number;
  totalAmount: number;
  calculatedAmount: number;
  discrepancy: number;
  status: BillFindingLevel;
  explanation: string;
  date?: string | null;
}

export interface BillShieldReport {
  billSummary: string;
  confirmedDiscrepancies: string[];
  clarificationItems: string[];
  insuranceQuestions: string[];
  billingQuestions: string[];
  documentsToRequest: string[];
  nextSteps: string[];
  grievanceAssistance: string;
  editableClarificationLetter: string;
}

export interface BillAnalysisResponse {
  ok: boolean;
  items: AnalyzedBillItem[];
  categoryTotals: Record<string, number>;
  initialEstimatedCost: number | null;
  finalBilledAmount: number;
  billedSubtotal: number;
  calculatedTotal: number;
  computedSubtotal: number;
  discounts: number;
  insuranceDeductions: number;
  insuranceDeduction: number;
  patientPayableAmount: number;
  computedNetPayable: number;
  declaredTotal: number | null;
  estimatedAmount: number | null;
  confirmedDiscrepancyAmount: number;
  clarificationItemsCount: number;
  clarificationAmount: number;
  estimateVariance: number | null;
  levelCounts: {
    RED: number;
    AMBER: number;
    GREEN: number;
  };
  findings: BillAnalysisFinding[];
  billingQuestionsEn: string[];
  billingQuestionsTe: string[];
  explanationEn: string;
  explanationTe: string;
  report: BillShieldReport;
}

export interface SchemeAssessmentCard {
  schemeId: string;
  officialName: string;
  teluguName: string;
  jurisdiction: 'central' | 'state';
  operationalStatus: string;
  coverageLimits: string;
  outcome: EligibilityOutcome;
  whyApplies: string;
  satisfiedConditions: string[];
  missingInformation: string[];
  potentialExclusions: string[];
  requiredDocuments: string[];
  nextAction: string;
  officialSourceUrls: string[];
  lastVerifiedDate: string;
  governmentOrderRef: string;
  unresolvedNotes?: string;
}

export interface BimaConceptCard {
  id: string;
  title: string;
  teluguTitle: string;
  summary: string;
  teluguSummary?: string;
  points: string[];
  officialSource: string | null;
}

export interface ProviderStatus {
  activeProvider: string;
  geminiActive: boolean;
  geminiConfigured: boolean;
  reason: string;
}

export interface PendingQuestionState {
  questionId: string;
  field: string;
  promptText: string;
  expectedType: string;
  acceptedOptions: string[];
  askedAtTurn: number;
}

export interface ConversationSessionState {
  sessionId?: string;
  language: AssistantLanguage;
  goal?: string;
  context: ExtractedContext;
  pendingQuestion?: PendingQuestionState | null;
  unresolvedRequirements?: string[];
  history?: Array<{
    turn: number;
    role: 'family' | 'assistant';
    text: string;
    intent?: string;
    fieldAnswered?: string | null;
    askedField?: string | null;
  }>;
  unclearAttempts: number;
  turnCount: number;
  completed: boolean;
}

export interface TranscriptMessage {
  id: string;
  sender: 'family' | 'assistant';
  language: SupportedLanguage;
  text: string;
  translation?: string;
  timestamp: string;
  highlights?: string[];
  detectedLanguageCode?: string;
  hasAudio?: boolean;
}

export interface TranscribeResponse {
  ok: boolean;
  transcript: string;
  languageCode: string;
  model: string;
  mode: string;
  requestId: string | null;
  audioDurationSeconds: number | null;
}

export interface SynthesizeResponse {
  ok: boolean;
  audioBase64: string;
  mimeType: string;
  languageCode: string;
  model: string;
  speaker: string;
  pace: number;
  requestId: string | null;
}

export interface ConversationResponse {
  ok: boolean;
  replyText: string;
  spokenText?: string;
  intent?: string;
  language: AssistantLanguage;
  state: ConversationSessionState;
  unclear: boolean;
  privacyBlocked?: boolean;
  suggestTextFallback: boolean;
  assessmentCards?: SchemeAssessmentCard[];
  bimaCards?: BimaConceptCard[];
  financialWarnings?: FinancialWarning[];
  aidStacker?: AidStackerPayload | null;
  officialContacts?: OfficialContactsPayload | null;
  hospitalNavigation?: HospitalNavigationPayload | null;
  appealGuidance?: AppealGuidance | null;
  dischargeChecklist?: DischargeChecklistPayload | null;
  doctorPrep?: DoctorPrepPayload | null;
  actionPlan?: PersonalizedActionPlan | null;
  smartSuggestions?: SmartSuggestion[];
  quickOptions?: QuickOption[];
  overlappingGuidance?: string[];
  nextQuestion?: { field: string; prompt: string; quickOptions?: QuickOption[] } | null;
  providerStatus?: ProviderStatus;
  retrievedCount?: number;
}

export interface EligibilityAssessmentResponse {
  ok: boolean;
  schemaVersion: string;
  lastReviewed: string;
  assessments: SchemeAssessmentCard[];
  topRelevant: SchemeAssessmentCard[];
  notMeetingRequirements: SchemeAssessmentCard[];
  overlappingGuidance: string[];
  nextQuestion: { field: string; prompt: string } | null;
}

export interface VoiceErrorState {
  code: string;
  message: string;
  teluguMessage?: string;
  retryable: boolean;
}

export interface SampleScheme {
  id: string;
  name: string;
  localName?: string;
  scope: string;
  relevanceLabel: 'High Match (Illustrative)' | 'Possible Match (Illustrative)' | 'Verify Locally (Illustrative)';
  summary: string;
  indicativeCoverage: string;
  documentsNeeded: string[];
  accent: 'sunset' | 'indigo' | 'compassion';
}

export interface BillLineItem {
  id: string;
  category:
    | 'Room & ICU'
    | 'Consultation'
    | 'Diagnostics'
    | 'Medicines'
    | 'Pharmacy & Consumables'
    | 'Consumables'
    | 'Procedure'
    | 'Administration'
    | 'Other / Administration';
  description: string;
  date: string;
  quantity: number;
  unitAmount: number;
  totalAmount: number;
  flag?: 'duplicate-check' | 'clarify-code' | 'bundled-item';
  flagNote?: string;
}

export interface SyntheticBill {
  id: string;
  label: string;
  categoryTag?: string;
  hospitalName: string;
  patientAlias: string;
  admissionPeriod: string;
  billNumber: string;
  estimatedAmount?: number | null;
  discounts?: number;
  statedDiscountApplied?: number | null;
  insuranceDeduction?: number;
  expectedInsuranceApproved?: number | null;
  declaredTotal?: number | null;
  items: BillLineItem[];
  summaryPlainEn: string;
  summaryPlainTe: string;
  summaryPlainHi: string;
}

export interface DemoScenarioProfile {
  id: string;
  title: string;
  category: string;
  featuredOnHome?: boolean;
  homeBadge?: string;
  patientAlias: string;
  ageDisplay: string;
  patientRelationship: string;
  professionOrEmployment: string;
  locationDisplay: string;
  existingCoverageLabel: string;
  healthcareProblem: string;
  primaryObjective: string;
  initialUserPrompt: string;
  editableDefaults: {
    age: number;
    ageDisplay?: string;
    district: string;
    state: string;
    employment: string;
    coverage: string;
  };
  suggestedFollowUps: string[];
}

export interface HealthCardDemoProfile {
  id: string;
  cardName: string;
  teluguName: string;
  isFinancialCoverage: boolean;
  coverageSummary: string;
  identityVsCoverageNote: string;
  howToIdentify: string;
  howToVerify: string;
  hospitalsGuidance: string;
  officialHelpline: string;
  officialUrl: string;
  demoPrompt: string;
}

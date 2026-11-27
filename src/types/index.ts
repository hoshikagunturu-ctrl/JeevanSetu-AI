export type SupportedLanguage = 'en' | 'te' | 'hi';

export type VoiceState =
  | 'ready'
  | 'listening'
  | 'understanding'
  | 'processing'
  | 'speaking'
  | 'completed';

export interface TranscriptMessage {
  id: string;
  sender: 'family' | 'assistant';
  language: SupportedLanguage;
  text: string;
  translation?: string;
  timestamp: string;
  highlights?: string[];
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
  category: 'Room & ICU' | 'Diagnostics' | 'Pharmacy & Consumables' | 'Procedure' | 'Administration';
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
  hospitalName: string;
  patientAlias: string;
  admissionPeriod: string;
  billNumber: string;
  items: BillLineItem[];
  summaryPlainEn: string;
  summaryPlainTe: string;
  summaryPlainHi: string;
}

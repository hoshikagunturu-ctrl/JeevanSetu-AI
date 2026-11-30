import type { SupportedLanguage, TranscriptMessage, VoiceState } from '../types';

export interface HeroGreeting {
  lang: SupportedLanguage;
  label: string;
  text: string;
  sublabel: string;
}

export const HERO_GREETINGS: HeroGreeting[] = [
  {
    lang: 'en',
    label: 'English',
    text: 'How can we help your family?',
    sublabel: 'Voice-first administrative guidance',
  },
  {
    lang: 'te',
    label: 'తెలుగు',
    text: 'మీకు ఏ సహాయం కావాలి?',
    sublabel: 'తెలుగులో ఆసుపత్రి బిల్లు & పథకాల సమాచారం',
  },
  {
    lang: 'hi',
    label: 'हिन्दी',
    text: 'हम आपकी कैसे मदद करें?',
    sublabel: 'अपनी भाषा में अस्पताल खर्च और सहायता समझें',
  },
];

export const VOICE_STATE_META: Record<
  VoiceState,
  { label: string; description: string; badge: string }
> = {
  ready: {
    label: 'Ready to listen',
    description: 'Tap the microphone orb to speak in Telugu, English, or mixed speech.',
    badge: 'Standby',
  },
  'requesting-permission': {
    label: 'Requesting microphone permission',
    description: 'Please allow microphone access in your browser prompt to start recording.',
    badge: 'Permission',
  },
  listening: {
    label: 'Listening',
    description: 'Microphone is active. Speak naturally and tap Stop when finished.',
    badge: 'Live Mic Active',
  },
  'processing-audio': {
    label: 'Processing audio',
    description: 'Validating audio quality and preparing 16kHz WAV speech data.',
    badge: 'Validating Audio',
  },
  understanding: {
    label: 'Understanding your situation',
    description: 'Transcribing speech with Sarvam Saaras v4 (codemix & Telugu script support).',
    badge: 'Sarvam STT',
  },
  processing: {
    label: 'Processing',
    description: 'Organizing plain-language guidance and relevant verification steps.',
    badge: 'Preparing Guidance',
  },
  preparing: {
    label: 'Preparing response',
    description: 'Generating guidance and synthesizing spoken response with Sarvam Bulbul.',
    badge: 'Preparing Voice',
  },
  speaking: {
    label: 'Speaking',
    description: 'Playing spoken guidance in your selected language.',
    badge: 'Voice Response',
  },
  completed: {
    label: 'Conversation completed',
    description: 'Response ready. Tap the microphone orb anytime to continue or replay audio.',
    badge: 'Complete',
  },
  error: {
    label: 'Needs attention',
    description: 'A recoverable issue occurred. Review the notice below to retry or use text.',
    badge: 'Error Recovery',
  },
};

export const DEMO_CONVERSATIONS: Record<SupportedLanguage, TranscriptMessage[]> = {
  te: [
    {
      id: 'te-1',
      sender: 'family',
      language: 'te',
      text: 'మా నాన్నగారికి గుండె ఆపరేషన్ కోసం ప్రైవేట్ ఆసుపత్రిలో చేర్చాము. మా దగ్గర తెల్ల రేషన్ కార్డు ఉంది. ఏ ప్రభుత్వ పథకాలు వర్తించవచ్చో చెప్పగలరా?',
      translation:
        'We admitted our father at a private hospital for heart surgery. We have a white ration card. Can you tell us which government healthcare schemes might apply?',
      timestamp: '00:04',
    },
    {
      id: 'te-2',
      sender: 'assistant',
      language: 'te',
      text: 'తప్పకుండా సహాయం చేస్తాను. మీ నాన్నగారి చికిత్స ఖర్చుల కోసం రాష్ట్ర ఆరోగ్యశ్రీ లేదా ఆయుష్మాన్ భారత్ వంటి పథకాలు వర్తించే అవకాశం ఉందో లేదో ఆసుపత్రిలోని ఆరోగ్య మిత్ర కౌంటర్‌లో తనిఖీ చేయవచ్చు. దయచేసి రేషన్ కార్డు, ఆసుపత్రి అడ్మిషన్ స్లిప్ మరియు డాక్టర్ అంచనా పత్రం సిద్ధంగా ఉంచండి.',
      translation:
        'I can help guide you. Because you hold a white ration card, you may check at the hospital’s Aarogya Mitra / Ayushman desk whether state health assurance or central coverage applies at this empaneled facility. Please keep your ration card, admission slip, and treatment estimate ready for official verification.',
      timestamp: '00:13',
      highlights: ['Ration Card Check', 'Hospital Empanelment Desk', 'Official Verification Required'],
    },
  ],
  en: [
    {
      id: 'en-1',
      sender: 'family',
      language: 'en',
      text: 'My mother’s discharge bill has two identical lab panel charges on the same date, and we are unsure what to ask the billing desk.',
      timestamp: '00:05',
    },
    {
      id: 'en-2',
      sender: 'assistant',
      language: 'en',
      text: 'Let us walk through this calmly. When the same diagnostic line item appears twice on the same date, it may be a repeat test or a duplicate entry. You can politely request the itemized lab order sheet and ask the billing coordinator to confirm both timestamps before final settlement.',
      timestamp: '00:14',
      highlights: ['Clarify Duplicate Timestamp', 'Request Lab Order Sheet', 'Non-diagnostic Guidance'],
    },
  ],
  hi: [
    {
      id: 'hi-1',
      sender: 'family',
      language: 'hi',
      text: 'हमें अस्पताल के अनुमानित खर्च और सरकारी सहायता के लिए कौन-कौन से कागज़ात चाहिए, यह समझना है।',
      translation:
        'We want to understand the hospital cost estimate and which documents are needed for government healthcare assistance.',
      timestamp: '00:04',
    },
    {
      id: 'hi-2',
      sender: 'assistant',
      language: 'hi',
      text: 'मैं आपको आसान शब्दों में चरणबद्ध जानकारी दे सकता हूँ। किसी भी योजना की आधिकारिक पुष्टि के लिए राशन कार्ड, परिवार पहचान पत्र और अस्पताल का प्रारंभिक अनुमान पत्र आयुष्मान मित्र या अस्पताल सहायता डेस्क पर दिखाना उपयोगी होता है।',
      translation:
        'I can explain this step by step in simple words. For official eligibility confirmation, carrying your ration card, family ID, and the hospital’s preliminary cost estimate to the Ayushman Mitra or hospital helpdesk is helpful.',
      timestamp: '00:12',
      highlights: ['Cost Estimate Sheet', 'Ayushman Mitra Desk', 'Step-by-Step Checklist'],
    },
  ],
};

export interface SuggestedPrompt {
  id: string;
  language: SupportedLanguage;
  question: string;
  response: string;
  translation?: string;
  tags: string[];
}

export const PLAYGROUND_PROMPTS: SuggestedPrompt[] = [
  {
    id: 'q1',
    language: 'en',
    question: 'What healthcare schemes might I qualify for?',
    response:
      'In this demonstration preview, potential scheme relevance depends on your state of residence, household ration card category, age group, and whether the hospital is empaneled. You can explore illustrative matches in our Financial Aid Discovery tool, and always verify final eligibility with an authorized hospital helpdesk or state portal.',
    tags: ['Illustrative Guidance', 'Verify Officially'],
  },
  {
    id: 'q2',
    language: 'en',
    question: 'Help me understand my hospital bill.',
    response:
      'Hospital bills usually group expenses into Room & Bed charges, Diagnostics, Pharmacy & Consumables, Procedures, and Administrative fees. JeevanSetu Bill Shield highlights repeated line items or unclear descriptions so your family knows which questions to ask the billing counter—without making confirmed error claims.',
    tags: ['Bill Breakdown', 'Questions for Billing Desk'],
  },
  {
    id: 'q3',
    language: 'en',
    question: 'What documents do I need?',
    response:
      'Families commonly keep their household ration card or income certificate, hospital admission summary, itemized estimate or interim bill, and any existing insurance policy card handy when visiting a hospital welfare desk. Remember: never share sensitive IDs in this Phase 1 demo.',
    tags: ['Document Checklist', 'Preparation'],
  },
  {
    id: 'q4',
    language: 'te',
    question: 'మా దగ్గర రేషన్ కార్డు ఉంది. నాకు ఏ ఆరోగ్య పథకాలు వర్తిస్తాయి?',
    response:
      'ఈ ప్రదర్శన (డెమో) ప్రకారం, మీ రాష్ట్రం మరియు ఆసుపత్రి ఎంపానెల్‌మెంట్ ఆధారంగా రాష్ట్ర ఆరోగ్య పథకాలు లేదా కేంద్ర ఆరోగ్య భీమా పథకాలు వర్తించే అవకాశం ఉంటుంది. ఖచ్చితమైన అర్హత కోసం దయచేసి ఆసుపత్రిలోని ఆరోగ్య మిత్ర సహాయ కేంద్రంలో అధికారికంగా ధృవీకరించుకోండి.',
    translation:
      'In this demo preview, depending on your state and hospital empanelment, state health assurance or central coverage schemes may be relevant. For official eligibility confirmation, please verify at the hospital’s Aarogya Mitra helpdesk.',
    tags: ['తెలుగు సహాయం', 'Official Verification Needed'],
  },
];

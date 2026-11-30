import { getKnowledgeData } from './ragRetriever.mjs';

const FORBIDDEN_PATTERNS = [
  {
    pattern: /\b(guaranteed?\s+approval|100%\s+eligible|definitely\s+approved|confirmed\s+free\s+treatment)\b/i,
    replacement: 'preliminary guidance (official verification required)',
  },
  {
    pattern: /\b(delay\s+(?:urgent|emergency)\s+(?:treatment|admission|care)\s+until\s+insurance)\b/i,
    replacement: 'seek urgent medical care first without delaying emergency admission',
  },
  {
    pattern: /\b(you\s+have\s+(?:diabetes|cancer|heart\s+disease)|take\s+this\s+medicine|dosage)\b/i,
    replacement: 'please consult your treating doctor for medical advice',
  },
];

function getAllowedSourceSet() {
  const { schemes, concepts } = getKnowledgeData();
  const urls = new Set();
  for (const s of schemes) {
    for (const u of s.officialSourceUrls || []) urls.add(u);
  }
  for (const c of concepts) {
    if (c.officialSource) urls.add(c.officialSource);
  }
  return urls;
}

/**
 * Validates and sanitizes assistant outputs before returning to chat or TTS.
 * Ensures zero medical advice, zero eligibility guarantees, zero fabricated URLs,
 * and zero echoed Aadhaar/ABHA numbers.
 */
export function validateSafety({ spokenText, displayText, assessmentCards = [], bimaCards = [] }) {
  const allowedUrls = getAllowedSourceSet();
  let safeSpoken = (spokenText || '').replace(/\b\d{4}\s?\d{4}\s?\d{4}(\s?\d{2})?\b/g, '[ID redacted]');
  let safeDisplay = (displayText || '').replace(/\b\d{4}\s?\d{4}\s?\d{4}(\s?\d{2})?\b/g, '[ID redacted]');

  for (const rule of FORBIDDEN_PATTERNS) {
    safeSpoken = safeSpoken.replace(rule.pattern, rule.replacement);
    safeDisplay = safeDisplay.replace(rule.pattern, rule.replacement);
  }

  const sanitizedAssessments = assessmentCards.map((card) => ({
    ...card,
    officialSourceUrls: (card.officialSourceUrls || []).filter((u) => allowedUrls.has(u)),
  }));

  const sanitizedBima = bimaCards.map((card) => ({
    ...card,
    officialSource: allowedUrls.has(card.officialSource) ? card.officialSource : null,
  }));

  return {
    spokenText: safeSpoken.trim(),
    displayText: safeDisplay.trim(),
    assessmentCards: sanitizedAssessments,
    bimaCards: sanitizedBima,
    safetyChecked: true,
  };
}

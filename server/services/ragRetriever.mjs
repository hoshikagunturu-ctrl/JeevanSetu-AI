import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadKnowledgeBase, rebuildRetrievalIndex, tokenizeText } from '../scripts/knowledgeManager.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_PATH = path.resolve(__dirname, '../knowledge/rag_index.json');

let cachedKnowledge = null;
let cachedIndex = null;

export function getKnowledgeData() {
  if (!cachedKnowledge) {
    cachedKnowledge = loadKnowledgeBase();
  }
  if (!cachedIndex) {
    if (fs.existsSync(INDEX_PATH)) {
      cachedIndex = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
    } else {
      cachedIndex = rebuildRetrievalIndex();
    }
  }
  return {
    schemes: cachedKnowledge.schemesJson.schemes,
    concepts: cachedKnowledge.conceptsJson.concepts,
    schemaVersion: cachedKnowledge.schemesJson.schemaVersion,
    lastReviewed: cachedKnowledge.schemesJson.lastReviewed,
    index: cachedIndex,
  };
}

export function refreshKnowledgeCache() {
  cachedKnowledge = null;
  cachedIndex = null;
  return getKnowledgeData();
}

const ROMANIZED_TELUGU_SYNONYMS = [
  [/\b(nanna|naanna|tandri|father|dad|papa)\b/i, 'father parent senior'],
  [/\b(amma|talli|mother|mom)\b/i, 'mother parent'],
  [/\b(koduku|abbayi|son)\b/i, 'son child dependent'],
  [/\b(kuthuru|ammayi|daughter)\b/i, 'daughter child dependent'],
  [/\b(bima|beema|bhima)\b/i, 'bima insurance policy'],
  [/\b(arogyasri|aarogyasri|arogya sri|vaidya seva|vaidyaseva)\b/i, 'ntr vaidya seva aarogyasri ap'],
  [/\b(udyoga|udyogi|employee|pension|pensioner|retired|retire)\b/i, 'employee pensioner ehs cghs echs esic'],
  [/\b(prabhutva|sarkari|govt|government)\b/i, 'government state central'],
  [/\b(musali|vruddha|vruddhulu|pedda|age|vayassu|vayasu)\b/i, 'senior citizen 70+ age'],
  [/\b(ration|rice card|white card|tella card|tella ration)\b/i, 'white ration rice card bpl aay'],
  [/\b(chikkitsa|hospital|admit|surgery|operation|bill|kharchu)\b/i, 'hospitalization treatment surgery cashless'],
  [/\b(naku|naaku|naa kosam|naakosam|self)\b/i, 'self patient'],
  [/(health\s*card|హెల్త్\s*కార్డు|ఆరోగ్య\s*కార్డు|abha|ఆభా|ayushman\s*card)/i, 'pmjay ayushman ntr vaidya seva ehs cghs esic echs abha card cashless'],
  [/(bill\s*shield|consumables|deductible|co-?pay|pre-?auth|discrepancy|డబుల్\s*బిల్|కన్జ్యూమబుల్స్)/i, 'cashless reimbursement tpa claim billing network hospital'],
];

export function expandMultilingualQuery(queryText) {
  let expanded = queryText || '';
  for (const [pattern, addition] of ROMANIZED_TELUGU_SYNONYMS) {
    if (pattern.test(expanded)) {
      expanded += ` ${addition}`;
    }
  }
  return expanded;
}

/**
 * Hybrid semantic-alias + TF-IDF style keyword retrieval over verified scheme & concept records.
 * Every retrieved record includes supporting evidence and official source URLs.
 */
export function retrieveRelevantKnowledge(queryText, context = {}, topK = 5) {
  const { schemes, concepts, index } = getKnowledgeData();
  const expandedQuery = expandMultilingualQuery(queryText);

  // Boost query with structured context terms
  const contextTokens = [];
  if (context.state) contextTokens.push(context.state);
  if (context.employmentType) contextTokens.push(context.employmentType.replace(/_/g, ' '));
  if (context.patientAge && context.patientAge >= 70) contextTokens.push('70+ senior vaya vandana');
  if (context.rationCard === 'white_rice' || context.rationCard === 'aay') contextTokens.push('white ration rice card bpl');
  if (context.bimaContext) contextTokens.push('bima insurance policy claim');
  if (context.healthCardType) contextTokens.push(context.healthCardType.replace(/_/g, ' '));
  if (context.existingCoverage?.length) contextTokens.push(context.existingCoverage.join(' '));

  const queryTokens = new Set(tokenizeText(`${expandedQuery} ${contextTokens.join(' ')}`));
  const schemeMap = new Map(schemes.map((s) => [s.id, s]));
  const conceptMap = new Map(concepts.map((c) => [c.id, c]));

  const scoredSchemes = [];
  const scoredConcepts = [];

  for (const doc of index.documents) {
    const docTokenSet = new Set(doc.tokens);
    let overlap = 0;
    for (const qt of queryTokens) {
      if (docTokenSet.has(qt)) {
        overlap += 1;
      }
    }

    // Exact abbreviation / name boosts
    const lowerQ = expandedQuery.toLowerCase();
    if (doc.kind === 'scheme') {
      const s = schemeMap.get(doc.docId);
      if (!s) continue;
      for (const alt of [s.officialName, ...(s.alternativeNames || [])]) {
        if (alt && lowerQ.includes(alt.toLowerCase())) {
          overlap += 4;
        }
      }
      if (s.id === 'ap-ntr-vaidya-seva' && (context.state === 'Andhra Pradesh' || lowerQ.includes('andhra') || lowerQ.includes('ఆరోగ్యశ్రీ'))) {
        overlap += 2;
      }
      if (s.id === 'ab-pmjay-vaya-vandana' && (context.patientAge >= 70 || /70|వయ వందన/.test(lowerQ))) {
        overlap += 3;
      }
      if (overlap > 0) {
        scoredSchemes.push({
          score: overlap,
          scheme: s,
          citations: s.officialSourceUrls,
        });
      }
    } else if (doc.kind === 'concept') {
      const c = conceptMap.get(doc.docId);
      if (!c) continue;
      for (const kw of c.keywords || []) {
        if (lowerQ.includes(kw.toLowerCase())) {
          overlap += 2;
        }
      }
      if (overlap > 0) {
        scoredConcepts.push({
          score: overlap,
          concept: c,
        });
      }
    }
  }

  scoredSchemes.sort((a, b) => b.score - a.score);
  scoredConcepts.sort((a, b) => b.score - a.score);

  return {
    schemes: scoredSchemes.slice(0, topK),
    concepts: scoredConcepts.slice(0, 3),
    queryTokenCount: queryTokens.size,
  };
}

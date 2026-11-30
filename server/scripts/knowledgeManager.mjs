import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KNOWLEDGE_DIR = path.resolve(__dirname, '../knowledge');

export function resolveKnowledgeFile(filename) {
  const localPath = path.join(KNOWLEDGE_DIR, filename);
  if (fs.existsSync(localPath)) return localPath;
  const cwdPath = path.resolve(process.cwd(), 'server', 'knowledge', filename);
  if (fs.existsSync(cwdPath)) return cwdPath;
  return localPath;
}

const SCHEMES_PATH = resolveKnowledgeFile('schemes.json');
const CONCEPTS_PATH = resolveKnowledgeFile('insuranceConcepts.json');
const INDEX_PATH = resolveKnowledgeFile('rag_index.json');

const REQUIRED_SCHEME_FIELDS = [
  'id',
  'officialName',
  'alternativeNames',
  'teluguName',
  'jurisdiction',
  'operationalStatus',
  'targetPopulation',
  'includedCategories',
  'excludedCategories',
  'ageRequirements',
  'incomeRequirements',
  'employmentRequirements',
  'residencyRequirements',
  'dependencyConditions',
  'rationCardRequirements',
  'existingInsuranceRestrictions',
  'specialExceptions',
  'coverageLimits',
  'coveredTreatments',
  'treatmentExclusions',
  'hospitalNetworkRequirements',
  'requiredDocuments',
  'applicationProcedure',
  'renewalRequirements',
  'claimProcedure',
  'officialAssistanceChannels',
  'officialSourceUrls',
  'governmentOrderRef',
  'effectiveDate',
  'lastVerifiedDate',
  'ruleEvidence',
  'unresolvedNotes',
  'version',
];

const SYNONYM_MAP = {
  pmjay: ['ayushman', 'bharat', 'modicare', 'nha', 'secc', 'ఆయుష్మాన్', '5 lakh'],
  vayavandana: ['70+', 'senior', 'elderly', 'వృద్ధులు', 'vaya', 'vandana', 'వయ', 'వందన'],
  vaidyaseva: ['ntr', 'aarogyasri', 'ysr', 'ఆరోగ్యశ్రీ', 'వైద్య', 'సేవ', 'rice card', 'white card'],
  ehs: ['state employee', 'govt employee', 'ప్రభుత్వ ఉద్యోగి', 'pensioner', 'ap ehs', 'apima'],
  cghs: ['central govt', 'central government', 'కేంద్ర ప్రభుత్వ', 'civil pensioner'],
  esic: ['esi', 'factory', 'wage', '21000', 'labour', 'కార్మిక'],
  echs: ['ex-servicemen', 'army', 'defence', 'military', 'సైనిక', 'మాజీ సైనికులు'],
  cmrf: ['chief minister', 'relief fund', 'loc', 'ముఖ్యమంత్రి', 'సహాయ నిధి'],
  ran: ['rashtriya arogya nidhi', 'rare disease', 'bpl', 'govt hospital'],
  hmdg: ['discretionary grant', 'health minister', '125000'],
  pmnrf: ['prime minister', 'pm relief', 'pmo'],
  wjhs: ['journalist', 'press', 'జర్నలిస్ట్'],
  bima: ['insurance', 'బీమా', 'beema', 'policy', 'claim', 'cashless', 'reimbursement', 'tpa', 'ped', 'waiting period'],
};

export function tokenizeText(text) {
  const normalized = (text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s+]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return [];
  const rawTokens = normalized.split(' ').filter((t) => t.length >= 2);
  const expanded = new Set(rawTokens);

  for (const [groupKey, terms] of Object.entries(SYNONYM_MAP)) {
    if (rawTokens.some((tok) => terms.some((t) => t.includes(tok) || tok.includes(t)))) {
      expanded.add(groupKey);
      for (const t of terms) expanded.add(t);
    }
  }
  return Array.from(expanded);
}

export function loadKnowledgeBase() {
  const schemesJson = JSON.parse(fs.readFileSync(SCHEMES_PATH, 'utf8'));
  const conceptsJson = JSON.parse(fs.readFileSync(CONCEPTS_PATH, 'utf8'));
  return { schemesJson, conceptsJson };
}

export function validateKnowledgeBase() {
  const { schemesJson, conceptsJson } = loadKnowledgeBase();
  const errors = [];
  const warnings = [];
  const seenIds = new Set();

  for (const scheme of schemesJson.schemes || []) {
    if (seenIds.has(scheme.id)) {
      errors.push(`Duplicate scheme id: ${scheme.id}`);
    }
    seenIds.add(scheme.id);

    for (const field of REQUIRED_SCHEME_FIELDS) {
      if (!(field in scheme) || scheme[field] === undefined || scheme[field] === null) {
        errors.push(`Scheme ${scheme.id} missing required field: ${field}`);
      }
    }

    if (!Array.isArray(scheme.officialSourceUrls) || scheme.officialSourceUrls.length === 0) {
      errors.push(`Scheme ${scheme.id} has no officialSourceUrls`);
    } else {
      for (const url of scheme.officialSourceUrls) {
        if (!/^https:\/\/.+(\.gov\.in|\.nic\.in)/i.test(url)) {
          warnings.push(`Scheme ${scheme.id} has non-.gov.in/.nic.in URL: ${url}`);
        }
      }
    }

    if (scheme.unresolvedNotes) {
      warnings.push(`${scheme.id}: ${scheme.unresolvedNotes}`);
    }
  }

  return {
    ok: errors.length === 0,
    schemeCount: (schemesJson.schemes || []).length,
    conceptCount: (conceptsJson.concepts || []).length,
    schemaVersion: schemesJson.schemaVersion,
    lastReviewed: schemesJson.lastReviewed,
    errors,
    warnings,
  };
}

export function rebuildRetrievalIndex() {
  const { schemesJson, conceptsJson } = loadKnowledgeBase();
  const documents = [];

  for (const s of schemesJson.schemes) {
    const searchable = [
      s.id,
      s.officialName,
      s.teluguName,
      ...(s.alternativeNames || []),
      s.targetPopulation,
      ...(s.includedCategories || []),
      ...(s.excludedCategories || []),
      s.ageRequirements,
      s.incomeRequirements,
      s.employmentRequirements,
      s.residencyRequirements,
      s.dependencyConditions,
      s.rationCardRequirements,
      s.existingInsuranceRestrictions,
      s.specialExceptions,
      s.coverageLimits,
      s.coveredTreatments,
      s.hospitalNetworkRequirements,
      s.governmentOrderRef,
    ].join(' ');

    documents.push({
      docId: s.id,
      kind: 'scheme',
      title: s.officialName,
      tokens: tokenizeText(searchable),
    });
  }

  for (const c of conceptsJson.concepts) {
    const searchable = [
      c.id,
      c.title,
      c.teluguTitle,
      ...(c.keywords || []),
      c.summary,
      c.teluguSummary,
      ...(c.points || []),
    ].join(' ');

    documents.push({
      docId: c.id,
      kind: 'concept',
      title: c.title,
      tokens: tokenizeText(searchable),
    });
  }

  const indexPayload = {
    generatedAt: new Date().toISOString(),
    schemaVersion: schemesJson.schemaVersion,
    documentCount: documents.length,
    documents,
  };

  fs.writeFileSync(INDEX_PATH, JSON.stringify(indexPayload, null, 2), 'utf8');
  return indexPayload;
}

// CLI execution when invoked directly
const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  const cmd = process.argv[2] || 'validate';
  if (cmd === 'validate') {
    const report = validateKnowledgeBase();
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exit(1);
  } else if (cmd === 'rebuild-index') {
    const validation = validateKnowledgeBase();
    if (!validation.ok) {
      console.error('Validation failed:', validation.errors);
      process.exit(1);
    }
    const idx = rebuildRetrievalIndex();
    console.log(`Rebuilt retrieval index: ${idx.documentCount} documents (${idx.schemaVersion}).`);
  } else {
    console.log('Usage: node server/scripts/knowledgeManager.mjs [validate|rebuild-index]');
  }
}

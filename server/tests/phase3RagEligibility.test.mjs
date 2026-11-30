import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { validateKnowledgeBase } from '../scripts/knowledgeManager.mjs';
import { createInitialSessionState, processConversationTurn } from '../services/conversationEngine.mjs';
import { assessEligibility } from '../services/eligibilityEngine.mjs';
import { createEmptyContext } from '../services/contextExtractor.mjs';

test('Knowledge base passes schema and authoritative source URL validation', () => {
  const report = validateKnowledgeBase();
  assert.equal(report.ok, true);
  assert.equal(report.schemeCount, 13);
  assert.equal(report.errors.length, 0);
});

test('Government employee & dependant exceptions follow verified rules', () => {
  // 1. AP State Govt regular employee -> EHS potentially eligible
  const ehsCtx = {
    ...createEmptyContext('en'),
    state: 'Andhra Pradesh',
    employmentType: 'state_govt',
    employmentMode: 'permanent',
    patientRelationship: 'self',
    patientAge: 48,
  };
  const ehsRes = assessEligibility(ehsCtx);
  const ehsCard = ehsRes.assessments.find((a) => a.schemeId === 'ap-ehs');
  assert.equal(ehsCard?.outcome, 'Potentially eligible');

  // 2. Contractual AP Govt worker <= 5 lakh -> EHS excluded, NTR Vaidya Seva potentially eligible
  const contractCtx = {
    ...createEmptyContext('en'),
    state: 'Andhra Pradesh',
    employmentType: 'contractual_govt',
    employmentMode: 'contractual',
    rationCard: 'white_rice',
    incomeTier: 'under_5lakh',
    patientAge: 40,
  };
  const contractRes = assessEligibility(contractCtx);
  assert.equal(
    contractRes.assessments.find((a) => a.schemeId === 'ap-ehs')?.outcome,
    'Does not appear to meet a specific verified requirement'
  );
  assert.equal(
    contractRes.assessments.find((a) => a.schemeId === 'ap-ntr-vaidya-seva')?.outcome,
    'Potentially eligible'
  );

  // 3. Central Govt son aged 27 without disability -> CGHS excluded; with disability -> potentially eligible
  const son27 = assessEligibility({
    ...createEmptyContext('en'),
    employmentType: 'central_govt',
    patientRelationship: 'son',
    patientAge: 27,
    disabilityDisclosed: false,
  });
  assert.equal(
    son27.assessments.find((a) => a.schemeId === 'cghs')?.outcome,
    'Does not appear to meet a specific verified requirement'
  );

  const son27Disabled = assessEligibility({
    ...createEmptyContext('en'),
    employmentType: 'central_govt',
    patientRelationship: 'son',
    patientAge: 27,
    disabilityDisclosed: true,
  });
  assert.equal(
    son27Disabled.assessments.find((a) => a.schemeId === 'cghs')?.outcome,
    'Potentially eligible'
  );

  // 4. Unmarried unemployed daughter aged 30 under AP EHS -> Potentially eligible (no age cap)
  const daughter30 = assessEligibility({
    ...createEmptyContext('en'),
    state: 'Andhra Pradesh',
    employmentType: 'state_govt',
    patientRelationship: 'daughter',
    patientAge: 30,
    patientMaritalStatus: 'unmarried',
    patientEarning: false,
  });
  assert.equal(
    daughter30.assessments.find((a) => a.schemeId === 'ap-ehs')?.outcome,
    'Potentially eligible'
  );
});

test('10-turn consecutive multilingual hands-free session retains and updates context cleanly', () => {
  let state = createInitialSessionState('te');
  const turns = [
    'నమస్కారం, మా నాన్న hospital లో admit అయ్యారు.',
    'మేము Guntur జిల్లాలో ఉంటాము.',
    'నాన్న వయస్సు 72 సంవత్సరాలు.',
    'ఆయనకు ప్రైవేట్ ఇన్సూరెన్స్ ఉంది కానీ ప్రభుత్వ పథకం వస్తుందా?',
    'Actually, wait — can he use Ayushman Vay Vandana even with private insurance?',
    'మా నాన్నగారికి CGHS లేదు, సాధారణ రైతు.',
    'What documents are required for Vaya Vandana?',
    'Does this hospital accept NTR Vaidya Seva?',
    'Wait, what if our private claim was rejected earlier?',
    'సరే ధన్యవాదాలు, తెలుగులో చివరి సారాంశం చెప్పండి.',
  ];

  for (let i = 0; i < turns.length; i += 1) {
    const res = processConversationTurn({ userText: turns[i], state });
    state = res.state;
    assert.ok(res.spokenText.length > 10, `Turn ${i + 1} spokenText empty`);
    assert.ok(res.replyText.length > 10, `Turn ${i + 1} replyText empty`);
    assert.equal(res.providerStatus.geminiActive, false);
  }

  assert.equal(state.turnCount, 10);
  assert.equal(state.context.district, 'Guntur');
  assert.equal(state.context.patientAge, 72);
});

test('Dynamic /api/schemes and /api/schemes/assess endpoints serve verified records', async () => {
  const testPort = 8794;
  const proc = spawn('node', ['server/index.mjs'], {
    env: { ...process.env, PORT: String(testPort) },
    stdio: 'pipe',
  });

  try {
    let ready = false;
    for (let i = 0; i < 20; i += 1) {
      try {
        const res = await fetch(`http://127.0.0.1:${testPort}/api/health`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    assert.ok(ready);

    const listRes = await fetch(`http://127.0.0.1:${testPort}/api/schemes`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.schemes.length, 13);

    const assessRes = await fetch(`http://127.0.0.1:${testPort}/api/schemes/assess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: {
          patientRelationship: 'mother',
          patientAge: 74,
          state: 'Andhra Pradesh',
          existingCoverage: ['private'],
        },
      }),
    });
    assert.equal(assessRes.status, 200);
    const assessJson = await assessRes.json();
    const vaya = assessJson.assessments.find((a) => a.schemeId === 'ab-pmjay-vaya-vandana');
    assert.equal(vaya?.outcome, 'Potentially eligible');
  } finally {
    proc.kill();
  }
});

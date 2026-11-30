import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeHospitalBill } from '../services/billAnalyzer.mjs';
import {
  createInitialSessionState,
  processConversationTurn,
} from '../services/conversationEngine.mjs';

test('Three-Level Bill Shield classifies RED math errors, AMBER unclear items, and GREEN clean lines with 7-part explanations', () => {
  // Combined RED + AMBER + GREEN
  const res = analyzeHospitalBill({
    items: [
      { id: '1', description: 'Specialized Assay Panel', category: 'Diagnostics', quantity: 3, unitPrice: 1500, billedAmount: 7300, date: '12 Oct' },
      { id: '2', description: 'CBC Test', category: 'Diagnostics', quantity: 1, unitPrice: 600, billedAmount: 600, date: '12 Oct' },
      { id: '3', description: 'CBC Test', category: 'Diagnostics', quantity: 1, unitPrice: 600, billedAmount: 600, date: '12 Oct' },
      { id: '4', description: 'OT Consumables Bundle', category: 'Consumables', quantity: 1, unitPrice: 8000, billedAmount: 8000, date: '12 Oct' },
      { id: '5', description: 'Physician Visit', category: 'Consultation', quantity: 2, unitPrice: 1000, billedAmount: 2000, date: '12 Oct' },
    ],
    estimatedAmount: 11000,
    discounts: 2000,
    statedDiscountApplied: 0,
    insuranceDeduction: 5000,
    expectedInsuranceApproved: 9000,
    declaredTotal: 15000,
  });

  assert.equal(res.levelCounts.RED >= 1, true);
  assert.equal(res.levelCounts.AMBER >= 2, true);
  assert.equal(res.levelCounts.GREEN >= 1, true);

  // Confirmed RED arithmetic difference excludes uncertain AMBER items
  // Line 1 diff = 2800; Missing discount = 2000; Final net mismatch = |15000 - (15700 - 2000 - 5000)| = 6300
  assert.ok(res.confirmedDiscrepancyAmount >= 2800);
  assert.ok(res.findings.some((f) => f.level === 'RED' && f.confirmed === true));
  assert.ok(res.findings.some((f) => f.level === 'AMBER' && f.confirmed === false));

  for (const f of res.findings) {
    assert.ok(f.detectedEn && f.detectedTe);
    assert.ok(f.whyAttentionEn && f.whyAttentionTe);
    assert.ok(f.calculationNote);
    assert.ok(f.missingInfo);
    assert.ok(f.askHospitalEn && f.askHospitalTe);
    assert.ok(f.department);
  }

  assert.ok(res.report.billSummary.includes('₹'));
  assert.ok(res.report.documentsToRequest.length >= 4);
  assert.ok(res.report.editableClarificationLetter.includes('Dear Hospital Billing'));
});

test('Clean Bill Shield invoice returns ALL GREEN and 0 RED/AMBER findings', () => {
  const clean = analyzeHospitalBill({
    items: [
      { id: 'c1', description: 'Twin-Sharing Bed (2 Days)', category: 'Room & ICU', quantity: 2, unitPrice: 2500, billedAmount: 5000 },
      { id: 'c2', description: 'Attending Physician Rounds', category: 'Consultation', quantity: 2, unitPrice: 1000, billedAmount: 2000 },
      { id: 'c3', description: 'Minor Endoscopic Procedure', category: 'Procedure', quantity: 1, unitPrice: 15500, billedAmount: 15500 },
    ],
    estimatedAmount: 23000,
    discounts: 1000,
    insuranceDeduction: 15000,
    declaredTotal: 6500,
  });

  assert.equal(clean.levelCounts.RED, 0);
  assert.equal(clean.levelCounts.AMBER, 0);
  assert.equal(clean.levelCounts.GREEN, 3);
  assert.equal(clean.confirmedDiscrepancyAmount, 0);
  assert.equal(clean.patientPayableAmount, 6500);
  assert.ok(/does not imply medical necessity/i.test(clean.explanationEn));

  // Estimate-to-final-bill jump (>15%) with clean math MUST be AMBER (never RED)
  const estimateJumpOnly = analyzeHospitalBill({
    items: [
      { id: 'e1', description: 'Twin-Sharing Bed (4 Days)', category: 'Room & ICU', quantity: 4, unitPrice: 2500, billedAmount: 10000 },
      { id: 'e2', description: 'Surgery Package', category: 'Procedure', quantity: 1, unitPrice: 20000, billedAmount: 20000 },
    ],
    estimatedAmount: 22000,
    declaredTotal: 30000,
  });
  assert.equal(estimateJumpOnly.levelCounts.RED, 0);
  assert.equal(estimateJumpOnly.levelCounts.AMBER, 1);
  assert.ok(estimateJumpOnly.findings.some((f) => f.id === 'amber-estimate-variance' && f.level === 'AMBER' && f.confirmed === false));
});

test('Voice assistant answers Bill Shield RED/AMBER/difference Q&A using attached activeBillSummary', () => {
  const analyzed = analyzeHospitalBill({
    items: [
      { id: '1', description: 'Assay Panel', category: 'Diagnostics', quantity: 3, unitPrice: 1500, billedAmount: 7300 },
      { id: '2', description: 'Ward Misc Bundle', category: 'Consumables', quantity: 1, unitPrice: 5000, billedAmount: 5000 },
    ],
  });

  const state = createInitialSessionState('en');
  const q1 = processConversationTurn({
    userText: 'Why is this item marked red and how much is the confirmed calculation difference?',
    language: 'en',
    state,
    billSummary: analyzed,
  });

  assert.equal(q1.intent, 'bill_question_qa');
  assert.ok(q1.replyText.includes('2,800'));
  assert.ok(/RED/i.test(q1.replyText));
  assert.ok(/AMBER/i.test(q1.replyText));
  assert.equal(q1.providerStatus.geminiActive, false);
});

test('Editing scenario values dynamically updates eligibility outcomes and supports Health Card demos', () => {
  const demoBase = 'For patient relationship father, age 55 years old, living in Guntur, Andhra Pradesh. Employment/profession: Private employee. Existing insurance/card: No insurance, APL income above 5 lakh.';
  const demoEditedSenior = 'For patient relationship father, age 74 years old, living in Guntur, Andhra Pradesh. Employment/profession: Retired. Existing insurance/card: No insurance.';

  const r1 = processConversationTurn({ userText: demoBase, state: createInitialSessionState('en') });
  const r2 = processConversationTurn({ userText: demoEditedSenior, state: createInitialSessionState('en') });

  const vaya1 = r1.assessmentCards.find((c) => c.schemeId === 'ab-pmjay-vaya-vandana');
  const vaya2 = r2.assessmentCards.find((c) => c.schemeId === 'ab-pmjay-vaya-vandana');
  assert.ok(!vaya1 || vaya1.outcome.startsWith('Does not'));
  assert.equal(vaya2?.outcome, 'Potentially eligible');

  // Health card intelligence: ABHA clarification
  const abhaRes = processConversationTurn({
    userText: 'My mother is 54 in Guntur with an LIC life policy — will those pay her hospital admission bill?',
    state: createInitialSessionState('en'),
  });
  assert.ok(/do not pay regular illness hospitalization/i.test(abhaRes.replyText) || abhaRes.bimaCards.length > 0);
});

test('Vercel serverless adapter handles pre-parsed req.body and __path rewrites for all core API routes', async () => {
  const { default: vercelHandler } = await import('../../api/index.mjs');

  const invokeMock = (method, url, bodyObj = undefined) =>
    new Promise((resolve) => {
      const headers = {};
      const req = {
        method,
        url,
        headers: { 'content-type': 'application/json', host: 'jeevansetu.vercel.app' },
        ...(bodyObj !== undefined ? { body: bodyObj } : {}),
      };
      const res = {
        statusCode: 200,
        setHeader(k, v) {
          headers[k.toLowerCase()] = v;
        },
        writeHead(s) {
          this.statusCode = s;
        },
        end(chunk) {
          resolve({
            status: this.statusCode,
            headers,
            json: chunk ? JSON.parse(chunk.toString()) : null,
          });
        },
      };
      vercelHandler(req, res);
    });

  const health = await invokeMock('GET', '/api/index?__path=health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'ok');
  assert.equal(health.json.knowledgeBase.schemeCount, 13);

  const assess = await invokeMock('POST', '/api/index?__path=schemes/assess', {
    context: { patientAge: 74, state: 'Andhra Pradesh', district: 'Guntur', rationCard: 'white_rice' },
  });
  assert.equal(assess.status, 200);
  assert.ok(assess.json.assessments.some((s) => s.schemeId === 'ab-pmjay-vaya-vandana'));

  const conv = await invokeMock('POST', '/api/index?__path=voice/conversation', {
    action: 'turn',
    userText: 'I have a health card',
    language: 'en',
  });
  assert.equal(conv.status, 200);
  assert.equal(conv.json.intent, 'health_card_identification');
  assert.ok(conv.json.quickOptions.some((o) => o.label.includes('ABHA')));

  const bill = await invokeMock('POST', '/api/index?__path=bill-shield/analyze', {
    items: [{ id: '1', description: 'Lab', quantity: 2, unitPrice: 500, billedAmount: 1500 }],
  });
  assert.equal(bill.status, 200);
  assert.equal(bill.json.levelCounts.RED, 1);

  const plan = await invokeMock('POST', '/api/index?__path=assistance/action-plan', {
    context: { patientAge: 68, state: 'Andhra Pradesh', district: 'Guntur' },
  });
  assert.equal(plan.status, 200);
  assert.ok(plan.json.actionPlan?.title);
});

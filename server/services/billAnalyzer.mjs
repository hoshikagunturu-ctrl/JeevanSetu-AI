/**
 * Advanced Three-Level Bill Shield Analyzer:
 * - RED (Confirmed calculation errors): qty * unit != billed, sum != stated subtotal/final,
 *   incorrect discount application, insurance deduction arithmetic mismatch.
 * - AMBER (Items requiring clarification): possible duplicates, unexplained consumables,
 *   miscellaneous/admin fees, unclear descriptions, >15% estimate increase, unclear package
 *   inclusions, insurance settlement discrepancies.
 * - GREEN (No issue detected): mathematically consistent line items with explicit non-certification caveat.
 */

const CATEGORY_PATTERNS = [
  ['Room & ICU', /\b(room|bed|ward|icu|nicu|picu|accommodation|nursing|tariff)\b/i],
  ['Consultation', /\b(consult|doctor\s*fee|physician|surgeon\s*fee|visit|rounds)\b/i],
  ['Diagnostics', /\b(lab|test|panel|cbc|blood|x-?ray|mri|ct\s*scan|ultrasound|echo|ecg|pathology|biopsy|lft|kft)\b/i],
  ['Medicines', /\b(med|pharmacy|drug|tablet|injection|iv\s*fluid|antibiotic|syrup|saline)\b/i],
  ['Procedure', /\b(surgery|procedure|ot\s*charge|theatre|anaesthesia|anesthesia|stent|dialysis|delivery|endoscopy|package)\b/i],
  ['Consumables', /\b(consumable|glove|syringe|suture|kit|dressing|cotton|gauze|catheter|mask|ppe)\b/i],
  ['Tax', /\b(gst|tax|cgst|sgst)\b/i],
];

function inferCategory(description, explicitCategory) {
  if (explicitCategory) return explicitCategory;
  for (const [cat, regex] of CATEGORY_PATTERNS) {
    if (regex.test(description)) return cat;
  }
  return 'Other / Administration';
}

export function parseRawBillText(rawText) {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsedItems = [];
  let idx = 1;

  for (const line of lines) {
    if (/^(item|description|particulars|total\s*bill|hospital\s*name|date)/i.test(line) && !/\d{3,}/.test(line)) {
      continue;
    }

    const nums = [];
    const numRegex = /(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)/gi;
    let m;
    while ((m = numRegex.exec(line)) !== null) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val)) nums.push({ val, index: m.index });
    }

    if (nums.length === 0) continue;

    let quantity = 1;
    let unitAmount = 0;
    let totalAmount = nums[nums.length - 1].val;

    if (nums.length >= 3) {
      const qCandidate = nums[nums.length - 3].val;
      const uCandidate = nums[nums.length - 2].val;
      if (qCandidate > 0 && qCandidate <= 60) {
        quantity = qCandidate;
        unitAmount = uCandidate;
      } else {
        unitAmount = totalAmount;
      }
    } else if (nums.length === 2) {
      const first = nums[0].val;
      if (first > 1 && first <= 31 && totalAmount >= first) {
        quantity = first;
        unitAmount = Math.round((totalAmount / quantity) * 100) / 100;
      } else {
        unitAmount = totalAmount;
      }
    } else {
      unitAmount = totalAmount;
    }

    const firstNumIdx = nums[0].index;
    const descPart = line
      .slice(0, firstNumIdx > 2 ? firstNumIdx : undefined)
      .replace(/[-|:₹]+$/g, '')
      .replace(/^\d+[.)]\s*/, '')
      .trim();

    const description = descPart || `Line Item ${idx}`;
    const calculatedAmount = Math.round(quantity * unitAmount * 100) / 100;

    parsedItems.push({
      id: `parsed-${idx}`,
      category: inferCategory(description),
      description,
      date: 'Unspecified date',
      quantity,
      unitPrice: unitAmount,
      unitAmount,
      billedAmount: totalAmount,
      totalAmount,
      calculatedAmount,
    });
    idx += 1;
  }

  return parsedItems;
}

function makeStructuredFinding({
  id,
  itemId = null,
  level, // 'RED' | 'AMBER'
  categoryTag,
  description,
  amount,
  discrepancyAmount = 0,
  confirmed = false,
  detectedEn,
  detectedTe,
  whyAttentionEn,
  whyAttentionTe,
  calculationNote = 'Not applicable (qualitative verification item)',
  missingInfo,
  askHospitalEn,
  askHospitalTe,
  department = 'Hospital Billing Desk',
}) {
  return {
    id,
    itemId,
    level,
    severity: level === 'RED' ? 'high' : 'caution',
    confirmed,
    type: categoryTag,
    description,
    amount,
    discrepancyAmount,
    detectedEn,
    detectedTe,
    whyAttentionEn,
    whyAttentionTe,
    calculationNote,
    missingInfo,
    askHospitalEn,
    askHospitalTe,
    department,
    note: detectedEn,
    noteEn: `${detectedEn} ${whyAttentionEn}`,
    noteTe: `${detectedTe} ${whyAttentionTe}`,
  };
}

export function analyzeHospitalBill({
  items = null,
  rawText = '',
  declaredTotal = null,
  statedSubtotal = null,
  estimatedAmount = null,
  discounts = 0,
  statedDiscountApplied = null,
  insuranceDeduction = 0,
  expectedInsuranceApproved = null,
  hospitalName = 'Hospital Billing Counter',
}) {
  const normalizedItems =
    Array.isArray(items) && items.length > 0
      ? items.map((item, i) => {
          const qty = Math.max(1, Number(item.quantity) || 1);
          const unit = Number(item.unitPrice ?? item.unitAmount) || 0;
          const billed =
            item.billedAmount !== undefined
              ? Number(item.billedAmount) || 0
              : item.totalAmount !== undefined
                ? Number(item.totalAmount) || 0
                : Math.round(qty * unit * 100) / 100;
          const effectiveUnit = unit || (qty > 0 ? Math.round((billed / qty) * 100) / 100 : 0);
          const calculated = Math.round(qty * effectiveUnit * 100) / 100;
          return {
            id: item.id || `item-${i + 1}`,
            category: inferCategory(item.description || '', item.category),
            description: (item.description || `Item ${i + 1}`).trim(),
            date: item.date || 'Unspecified date',
            quantity: qty,
            unitPrice: effectiveUnit,
            unitAmount: effectiveUnit,
            billedAmount: billed,
            totalAmount: billed,
            calculatedAmount: calculated,
            discrepancy: Math.round((billed - calculated) * 100) / 100,
          };
        })
      : parseRawBillText(rawText);

  const categoryTotals = {
    'Room & ICU': 0,
    Consultation: 0,
    Diagnostics: 0,
    Medicines: 0,
    Procedure: 0,
    Consumables: 0,
    Tax: 0,
    'Other / Administration': 0,
  };

  const findings = [];
  const itemStatusMap = new Map(); // itemId -> { status: 'RED' | 'AMBER' | 'GREEN', reason: string }
  const seenKeys = new Map();

  let billedSubtotal = 0;
  let calculatedSubtotal = 0;
  let confirmedArithmeticDiscrepancy = 0;

  for (const item of normalizedItems) {
    billedSubtotal += item.billedAmount;
    calculatedSubtotal += item.calculatedAmount;

    const catKey = item.category in categoryTotals ? item.category : 'Other / Administration';
    categoryTotals[catKey] += item.billedAmount;

    let itemStatus = 'GREEN';
    let itemExplanation = 'Mathematically consistent based on available rate and quantity details (not a certification of medical necessity or fair tariff).';

    // RED CHECK 1: Line-item qty * unitPrice !== billedAmount
    if (item.unitAmount > 0 && Math.abs(item.calculatedAmount - item.billedAmount) > 2) {
      const diff = Math.round(Math.abs(item.billedAmount - item.calculatedAmount) * 100) / 100;
      confirmedArithmeticDiscrepancy += diff;
      itemStatus = 'RED';
      itemExplanation = `Calculated ₹${item.calculatedAmount.toLocaleString('en-IN')} (${item.quantity} × ₹${item.unitAmount.toLocaleString('en-IN')}) differs from billed ₹${item.billedAmount.toLocaleString('en-IN')} by ₹${diff.toLocaleString('en-IN')}.`;

      findings.push(
        makeStructuredFinding({
          id: `red-arith-${item.id}`,
          itemId: item.id,
          level: 'RED',
          categoryTag: 'Confirmed Line-Item Calculation Error',
          description: item.description,
          amount: item.billedAmount,
          discrepancyAmount: diff,
          confirmed: true,
          detectedEn: `Line-item multiplication mismatch of ₹${diff.toLocaleString('en-IN')}.`,
          detectedTe: `యూనిట్ ధర × సంఖ్య లెక్కలో ₹${diff.toLocaleString('en-IN')} తేడా స్పష్టంగా ఉంది.`,
          whyAttentionEn: `Billed amount (₹${item.billedAmount.toLocaleString('en-IN')}) does not equal Quantity (${item.quantity}) × Unit Rate (₹${item.unitAmount.toLocaleString('en-IN')}).`,
          whyAttentionTe: `బిల్లు వేసిన మొత్తం (₹${item.billedAmount.toLocaleString('en-IN')}) మరియు ${item.quantity} × ₹${item.unitAmount.toLocaleString('en-IN')} = ₹${item.calculatedAmount.toLocaleString('en-IN')} సరిపోలడం లేదు.`,
          calculationNote: `${item.quantity} × ₹${item.unitAmount.toLocaleString('en-IN')} = ₹${item.calculatedAmount.toLocaleString('en-IN')} vs Billed ₹${item.billedAmount.toLocaleString('en-IN')} (Difference: ₹${diff.toLocaleString('en-IN')})`,
          missingInfo: 'Corrected unit tariff sheet or prorated quantity explanation if partial units were billed.',
          askHospitalEn: `For "${item.description}", ${item.quantity} × ₹${item.unitAmount.toLocaleString('en-IN')} comes to ₹${item.calculatedAmount.toLocaleString('en-IN')}, whereas the bill shows ₹${item.billedAmount.toLocaleString('en-IN')}. Could you recalculate and revise this entry by ₹${diff.toLocaleString('en-IN')}?`,
          askHospitalTe: `"${item.description}" కోసం ${item.quantity} × ₹${item.unitAmount.toLocaleString('en-IN')} = ₹${item.calculatedAmount.toLocaleString('en-IN')} అవుతుంది, కానీ బిల్లులో ₹${item.billedAmount.toLocaleString('en-IN')} ఉంది. దయచేసి ₹${diff.toLocaleString('en-IN')} లెక్కను సరిచేయగలరా?`,
          department: 'Hospital Billing Desk',
        })
      );
    }

    // AMBER CHECK 1: Possible Duplicate Entry
    const normDesc = item.description.toLowerCase().replace(/[^a-z0-9]/g, '');
    const dupKey = `${normDesc}|${item.date}|${item.billedAmount}`;
    if (seenKeys.has(dupKey)) {
      if (itemStatus !== 'RED') {
        itemStatus = 'AMBER';
        itemExplanation = `Appears more than once with identical description and amount on ${item.date}. Needs confirmation whether two separate services happened.`;
      }
      findings.push(
        makeStructuredFinding({
          id: `amber-dup-${item.id}`,
          itemId: item.id,
          level: 'AMBER',
          categoryTag: 'Possible Duplicate Charge',
          description: item.description,
          amount: item.billedAmount,
          confirmed: false,
          detectedEn: `Identical charge (₹${item.billedAmount.toLocaleString('en-IN')}) appears multiple times on ${item.date}.`,
          detectedTe: `"${item.description}" (₹${item.billedAmount.toLocaleString('en-IN')}) ${item.date}న ఒకటి కంటే ఎక్కువసార్లు కనిపిస్తోంది.`,
          whyAttentionEn: 'Repeated tests or ward items may reflect two legitimate timed administrations or an accidental double post.',
          whyAttentionTe: 'నిజంగా రెండుసార్లు పరీక్ష/సేవ జరిగిందా లేదా పొరపాటున రెండుసార్లు నమోదు అయిందా అనేది నిర్ధారించుకోవాలి.',
          calculationNote: 'Same amount posted multiple times — uncertain until clinical timestamps are checked.',
          missingInfo: 'Separate timestamped test reports, pharmacy indents, or nursing chart slips.',
          askHospitalEn: `"${item.description}" appears twice on ${item.date} for ₹${item.billedAmount.toLocaleString('en-IN')} each. Could you share separate timestamps or diagnostic reports confirming both were performed?`,
          askHospitalTe: `"${item.description}" (${item.date}) రెండుసార్లు ₹${item.billedAmount.toLocaleString('en-IN')} చొప్పున ఉంది — రెండు వేర్వేరు సమయాల రిపోర్టులు చూపించగలరా?`,
          department: catKey === 'Diagnostics' ? 'Diagnostics / Billing Desk' : 'Ward Nursing & Billing Desk',
        })
      );
    } else {
      seenKeys.set(dupKey, item.id);
    }

    // AMBER CHECK 2: Unexplained consumables / misc / administrative / unclear package inclusion / unclear description
    const isUnexplainedBundle = /(bundle|lump|misc|miscellaneous|sundr|handling|documentation|admin|consumable\s*(?:kit|pack|bundle|misc)|package\s*extra|add-?on|overcharge\s*check)/i.test(
      item.description
    );
    const isRoomSurge = /(room\s*upgrade|extra\s*bed|unplanned\s*icu|tariff\s*diff|surcharge)/i.test(item.description);
    const isUnclearDesc = item.description.length < 6 || /^item\s*\d+|code\s*#?\d+$/i.test(item.description);

    if (itemStatus !== 'RED' && (isUnexplainedBundle || isRoomSurge || isUnclearDesc) && item.billedAmount >= 1000) {
      itemStatus = 'AMBER';
      const tag = isRoomSurge
        ? 'Unexpected Room / Tariff Increase'
        : isUnclearDesc
          ? 'Unclear Service Description'
          : /package|suture|kit/i.test(item.description)
            ? 'Unclear Package Inclusion / Consumables'
            : 'Unexplained Consumables / Miscellaneous Charge';
      itemExplanation = `${tag}: Large or unitemized charge requiring written breakup before settlement.`;

      findings.push(
        makeStructuredFinding({
          id: `amber-clarify-${item.id}`,
          itemId: item.id,
          level: 'AMBER',
          categoryTag: tag,
          description: item.description,
          amount: item.billedAmount,
          confirmed: false,
          detectedEn: `${tag} of ₹${item.billedAmount.toLocaleString('en-IN')} lacks item-by-item breakdown or consent context.`,
          detectedTe: `"${item.description}" (₹${item.billedAmount.toLocaleString('en-IN')}) విడివిడిగా అంశాల వారీ వివరణ లేకుండా ఉంది.`,
          whyAttentionEn: 'Lump-sum consumables, miscellaneous fees, or extra room charges often overlap with primary surgery/room packages or non-medical insurer exclusions.',
          whyAttentionTe: 'విడివిడి లెక్క లేని కన్జ్యూమబుల్స్ లేదా అదనపు ఛార్జీలు ప్యాకేజీలో భాగమా కాదా అని తెలుసుకోవడం ముఖ్యం.',
          calculationNote: 'Arithmetic on the single line is consistent; inclusion/itemization requires verification.',
          missingInfo: 'Itemized batch-wise pharmacy slip, tariff consent sheet, or package inclusion schedule.',
          askHospitalEn: `May we have an itemized breakup for "${item.description}" (₹${item.billedAmount.toLocaleString('en-IN')}) and confirm whether any part is already included in our room or procedure package?`,
          askHospitalTe: `"${item.description}" (₹${item.billedAmount.toLocaleString('en-IN')}) కోసం విడివిడి అంశాల జాబితా ఇవ్వగలరా మరియు ఇది ప్యాకేజీలో భాగమా కాదా చెప్పగలరా?`,
          department: /room/i.test(tag) ? 'Admission & Billing Desk' : 'Pharmacy / Hospital Billing Desk',
        })
      );
    }

    itemStatusMap.set(item.id, { status: itemStatus, explanation: itemExplanation });
  }

  const netDiscount = Math.max(0, Number(discounts) || 0);
  const netInsurance = Math.max(0, Number(insuranceDeduction) || 0);
  const calculatedNetPayable = Math.max(0, calculatedSubtotal - netDiscount - netInsurance);

  // RED CHECK 2: Stated Subtotal vs sum of billed lines OR sum of calculated lines
  if (statedSubtotal !== null && statedSubtotal !== '' && Number.isFinite(Number(statedSubtotal))) {
    const stSub = Number(statedSubtotal);
    const diff = Math.round(Math.abs(stSub - calculatedSubtotal) * 100) / 100;
    if (diff > 2) {
      confirmedArithmeticDiscrepancy += diff;
      findings.push(
        makeStructuredFinding({
          id: 'red-subtotal-mismatch',
          level: 'RED',
          categoryTag: 'Incorrect Subtotal Calculation',
          description: 'Hospital Stated Subtotal vs. Calculated Item Sum',
          amount: stSub,
          discrepancyAmount: diff,
          confirmed: true,
          detectedEn: `Printed subtotal (₹${stSub.toLocaleString('en-IN')}) differs from independently calculated subtotal (₹${calculatedSubtotal.toLocaleString('en-IN')}) by ₹${diff.toLocaleString('en-IN')}.`,
          detectedTe: `ముద్రించిన సబ్-టోటల్ (₹${stSub.toLocaleString('en-IN')}) మరియు లెక్కించిన మొత్తం (₹${calculatedSubtotal.toLocaleString('en-IN')}) మధ్య ₹${diff.toLocaleString('en-IN')} తేడా ఉంది.`,
          whyAttentionEn: 'Adding line items independently shows an arithmetic gap before discounts/deductions.',
          whyAttentionTe: 'ప్రతి అంశాన్ని విడిగా కూడినప్పుడు సబ్-టోటల్ లెక్కలో తేడా కనిపించింది.',
          calculationNote: `Sum(qty × unit rate) = ₹${calculatedSubtotal.toLocaleString('en-IN')} vs Stated ₹${stSub.toLocaleString('en-IN')}`,
          missingInfo: 'Printed subtotal summation sheet.',
          askHospitalEn: `Our sum of the itemized lines is ₹${calculatedSubtotal.toLocaleString('en-IN')}, while the bill subtotal shows ₹${stSub.toLocaleString('en-IN')}. Could you check the ₹${diff.toLocaleString('en-IN')} addition difference?`,
          askHospitalTe: `అంశాలన్నీ కూడితే ₹${calculatedSubtotal.toLocaleString('en-IN')} వస్తోంది, కానీ సబ్-టోటల్ ₹${stSub.toLocaleString('en-IN')} గా ఉంది. దయచేసి ఈ ₹${diff.toLocaleString('en-IN')} తేడాను సరిచూడగలరా?`,
        })
      );
    }
  }

  // RED CHECK 3: Missing / incorrectly applied stated discount
  if (
    statedDiscountApplied !== null &&
    statedDiscountApplied !== '' &&
    Number.isFinite(Number(statedDiscountApplied)) &&
    Math.abs(Number(statedDiscountApplied) - netDiscount) > 2
  ) {
    const applied = Number(statedDiscountApplied);
    const diff = Math.round(Math.abs(netDiscount - applied) * 100) / 100;
    confirmedArithmeticDiscrepancy += diff;
    findings.push(
      makeStructuredFinding({
        id: 'red-discount-mismatch',
        level: 'RED',
        categoryTag: 'Incorrect / Missing Stated Discount',
        description: 'Agreed Discount vs. Discount Deducted on Bill',
        amount: diff,
        discrepancyAmount: diff,
        confirmed: true,
        detectedEn: `Agreed/stated discount was ₹${netDiscount.toLocaleString('en-IN')}, whereas only ₹${applied.toLocaleString('en-IN')} was deducted (₹${diff.toLocaleString('en-IN')} missing).`,
        detectedTe: `అంగీకరించిన డిస్కౌంట్ ₹${netDiscount.toLocaleString('en-IN')} కాగా ₹${applied.toLocaleString('en-IN')} మాత్రమే తగ్గించబడింది (₹${diff.toLocaleString('en-IN')} తేడా).`,
        whyAttentionEn: 'Confirmed concession or package discount appears omitted or under-applied in final arithmetic.',
        whyAttentionTe: 'హామీ ఇచ్చిన రాయితీ తుది లెక్కలో పూర్తిగా తగ్గించబడలేదు.',
        calculationNote: `Promised ₹${netDiscount.toLocaleString('en-IN')} − Applied ₹${applied.toLocaleString('en-IN')} = ₹${diff.toLocaleString('en-IN')}`,
        missingInfo: 'Signed discount/concession voucher from Hospital Administration or Medical Social Worker.',
        askHospitalEn: `Our concession approval reflects a ₹${netDiscount.toLocaleString('en-IN')} discount, while the invoice deducted ₹${applied.toLocaleString('en-IN')}. Please apply the remaining ₹${diff.toLocaleString('en-IN')} discount.`,
        askHospitalTe: `మా రాయితీ పత్రం ప్రకారం ₹${netDiscount.toLocaleString('en-IN')} డిస్కౌంట్ ఉండాలి కానీ ₹${applied.toLocaleString('en-IN')} మాత్రమే తగ్గించారు. దయచేసి మిగిలిన ₹${diff.toLocaleString('en-IN')} సరిచేయండి.`,
        department: 'Hospital Billing & Administration Desk',
      })
    );
  }

  // RED CHECK 4 / AMBER CHECK: Insurance deduction arithmetic vs expected insurer approval
  if (
    expectedInsuranceApproved !== null &&
    expectedInsuranceApproved !== '' &&
    Number.isFinite(Number(expectedInsuranceApproved)) &&
    Number(expectedInsuranceApproved) > 0
  ) {
    const expIns = Number(expectedInsuranceApproved);
    if (Math.abs(expIns - netInsurance) > 2) {
      const gap = Math.round(Math.abs(expIns - netInsurance) * 100) / 100;
      // If hospital shows insurer deduction strictly lower than TPA letter without non-medical split, flag RED/AMBER cleanly:
      const isShortDeduction = netInsurance < expIns;
      if (isShortDeduction) {
        findings.push(
          makeStructuredFinding({
            id: 'amber-ins-settlement',
            level: 'AMBER',
            categoryTag: 'Insurance Settlement / Deduction Discrepancy',
            description: 'Insurer Approved Amount vs. Deducted Credit on Bill',
            amount: gap,
            discrepancyAmount: 0,
            confirmed: false,
            detectedEn: `TPA/Insurer authorization shows ₹${expIns.toLocaleString('en-IN')}, while ₹${netInsurance.toLocaleString('en-IN')} is credited on the hospital bill (₹${gap.toLocaleString('en-IN')} variance).`,
            detectedTe: `ఇన్సూరెన్స్ ఆమోదం ₹${expIns.toLocaleString('en-IN')} ఉండగా బిల్లులో ₹${netInsurance.toLocaleString('en-IN')} మాత్రమే తగ్గించబడింది (₹${gap.toLocaleString('en-IN')} వ్యత్యాసం).`,
            whyAttentionEn: 'This difference could be due to insurer co-pay, room-rent proportionality, non-payable consumables, or an uncredited final enhancement letter.',
            whyAttentionTe: 'ఈ వ్యత్యాసానికి కో-పే, రూమ్ రెంట్ పరిమితి, లేదా ఫైనల్ ఎన్హాన్స్‌మెంట్ అప్‌డేట్ కాకపోవడం కారణం కావచ్చు.',
            calculationNote: `Approved ₹${expIns.toLocaleString('en-IN')} vs Credited ₹${netInsurance.toLocaleString('en-IN')} (Difference: ₹${gap.toLocaleString('en-IN')})`,
            missingInfo: 'Final TPA Settlement / Deduction Split Sheet showing item-wise disallowances.',
            askHospitalEn: `Could you share the insurer's final Deduction Split Sheet explaining the ₹${gap.toLocaleString('en-IN')} gap between approved ₹${expIns.toLocaleString('en-IN')} and credited ₹${netInsurance.toLocaleString('en-IN')}?`,
            askHospitalTe: `ఆమోదించిన ₹${expIns.toLocaleString('en-IN')} మరియు బిల్లులో తగ్గించిన ₹${netInsurance.toLocaleString('en-IN')} మధ్య ఉన్న ₹${gap.toLocaleString('en-IN')} తేడాకు TPA తగ్గింపు వివరాల పత్రం ఇవ్వగలరా?`,
            department: 'TPA / Insurance Cashless Desk',
          })
        );
      }
    }
  }

  // RED CHECK 5: Final Payable Total mismatch (declaredTotal vs calculatedNetPayable)
  if (declaredTotal !== null && declaredTotal !== '' && Number.isFinite(Number(declaredTotal))) {
    const dec = Number(declaredTotal);
    const diff = Math.round(Math.abs(dec - calculatedNetPayable) * 100) / 100;
    if (diff > 2) {
      confirmedArithmeticDiscrepancy += diff;
      findings.push(
        makeStructuredFinding({
          id: 'red-final-total-mismatch',
          level: 'RED',
          categoryTag: 'Confirmed Final Total / Net Payable Error',
          description: 'Printed Final Payable Total vs. Independent Net Calculation',
          amount: dec,
          discrepancyAmount: diff,
          confirmed: true,
          detectedEn: `Stated final payable is ₹${dec.toLocaleString('en-IN')}, whereas independent calculation (₹${calculatedSubtotal.toLocaleString('en-IN')} − ₹${netDiscount.toLocaleString('en-IN')} discount − ₹${netInsurance.toLocaleString('en-IN')} insurance) equals ₹${calculatedNetPayable.toLocaleString('en-IN')} (₹${diff.toLocaleString('en-IN')} difference).`,
          detectedTe: `తుది చెల్లింపు మొత్తం ₹${dec.toLocaleString('en-IN')} అని ఉంది, కానీ డిస్కౌంట్ మరియు బీమా తగ్గింపు తర్వాత అసలు మొత్తం ₹${calculatedNetPayable.toLocaleString('en-IN')} మాత్రమే (₹${diff.toLocaleString('en-IN')} తేడా).`,
          whyAttentionEn: 'Confirmed arithmetic error in net payable after subtracting discounts/insurance deductions.',
          whyAttentionTe: 'డిస్కౌంట్ లేదా బీమా తగ్గింపును తుది మొత్తంలో సరిగ్గా తీసివేయకపోవడం వల్ల తేడా వచ్చింది.',
          calculationNote: `₹${calculatedSubtotal.toLocaleString('en-IN')} − ₹${netDiscount.toLocaleString('en-IN')} − ₹${netInsurance.toLocaleString('en-IN')} = ₹${calculatedNetPayable.toLocaleString('en-IN')} vs Stated ₹${dec.toLocaleString('en-IN')}`,
          missingInfo: 'Revised invoice ledger reconciliation before final payment.',
          askHospitalEn: `Could you reconcile the confirmed ₹${diff.toLocaleString('en-IN')} arithmetic gap between the calculated net payable (₹${calculatedNetPayable.toLocaleString('en-IN')}) and printed total (₹${dec.toLocaleString('en-IN')})?`,
          askHospitalTe: `అన్ని తగ్గింపుల తర్వాత రావాల్సిన ₹${calculatedNetPayable.toLocaleString('en-IN')} మరియు బిల్లులో ఉన్న ₹${dec.toLocaleString('en-IN')} మధ్య ₹${diff.toLocaleString('en-IN')} తేడాను సరిచేయగలరా?`,
          department: 'Hospital Billing & Accounts Counter',
        })
      );
    }
  }

  // AMBER CHECK 3: Initial Estimate vs Final Bill Increase (>15%)
  const estVal =
    estimatedAmount !== null && estimatedAmount !== '' && Number.isFinite(Number(estimatedAmount))
      ? Number(estimatedAmount)
      : null;
  const estimateVariance = estVal !== null ? Math.round((billedSubtotal - estVal) * 100) / 100 : null;
  if (estVal !== null && estVal > 0 && billedSubtotal > estVal * 1.15) {
    findings.push(
      makeStructuredFinding({
        id: 'amber-estimate-variance',
        level: 'AMBER',
        categoryTag: 'Initial Estimate vs. Final Bill Increase (>15%)',
        description: 'Pre-Treatment Estimate vs. Final Gross Bill Variance',
        amount: Math.max(0, estimateVariance || 0),
        confirmed: false,
        detectedEn: `Gross bill (₹${billedSubtotal.toLocaleString('en-IN')}) exceeds the initial estimate (₹${estVal.toLocaleString('en-IN')}) by ₹${estimateVariance.toLocaleString('en-IN')}.`,
        detectedTe: `తుది బిల్లు (₹${billedSubtotal.toLocaleString('en-IN')}) ప్రారంభ అంచనా (₹${estVal.toLocaleString('en-IN')}) కంటే ₹${estimateVariance.toLocaleString('en-IN')} ఎక్కువగా ఉంది.`,
        whyAttentionEn: 'Additional ICU days, unplanned procedures, or room category changes can legitimately raise costs, but patients should receive written explanation.',
        whyAttentionTe: 'అదనపు ICU రోజులు లేదా చికిత్స మార్పుల వల్ల ఖర్చు పెరిగి ఉండవచ్చు, అయితే దానికి లిఖితపూర్వక కారణం తెలుసుకోవడం మంచిది.',
        calculationNote: `Final Gross ₹${billedSubtotal.toLocaleString('en-IN')} − Initial Estimate ₹${estVal.toLocaleString('en-IN')} = +₹${estimateVariance.toLocaleString('en-IN')}`,
        missingInfo: 'Written clinical variance note signed by the treating team / admission counselor.',
        askHospitalEn: `Our initial pre-treatment estimate was ₹${estVal.toLocaleString('en-IN')}, whereas the gross bill is ₹${billedSubtotal.toLocaleString('en-IN')}. Which extra clinical days, tests, or room tariff upgrades caused the ₹${estimateVariance.toLocaleString('en-IN')} increase?`,
        askHospitalTe: `మొదటి అంచనా ₹${estVal.toLocaleString('en-IN')} కాగా తుది బిల్లు ₹${billedSubtotal.toLocaleString('en-IN')} అయింది — పెరిగిన ₹${estimateVariance.toLocaleString('en-IN')} ఖర్చుకు గల చికిత్స వివరాలను ఇవ్వగలరా?`,
        department: 'Admission Desk & Treating Team',
      })
    );
  }

  // Build final line-item list enriched with RED/AMBER/GREEN classification
  const annotatedItems = normalizedItems.map((it) => {
    const st = itemStatusMap.get(it.id) || {
      status: 'GREEN',
      explanation: 'Mathematically consistent; does not guarantee medical necessity or approved tariff.',
    };
    return {
      ...it,
      status: st.status,
      explanation: st.explanation,
    };
  });

  const redFindings = findings.filter((f) => f.level === 'RED');
  const amberFindings = findings.filter((f) => f.level === 'AMBER');
  const greenCount = annotatedItems.filter((it) => it.status === 'GREEN').length;

  const clarificationAmount = amberFindings.reduce((acc, f) => acc + (Number(f.amount) || 0), 0);
  const billingQuestionsEn = findings.map((f) => f.askHospitalEn);
  const billingQuestionsTe = findings.map((f) => f.askHospitalTe);

  const finalBilledDisplayed =
    declaredTotal !== null && declaredTotal !== '' && Number.isFinite(Number(declaredTotal))
      ? Number(declaredTotal)
      : billedSubtotal;

  const explanationEn =
    annotatedItems.length === 0
      ? 'No bill line items entered yet. Add line items, choose one of the 12 fictional demo invoices, or paste/upload a redacted bill to analyze.'
      : `Analyzed ${annotatedItems.length} entries: ${redFindings.length} RED confirmed calculation error(s) totalling ₹${confirmedArithmeticDiscrepancy.toLocaleString('en-IN')} in confirmed discrepancy, ${amberFindings.length} AMBER item(s) requiring clarification (₹${clarificationAmount.toLocaleString('en-IN')} — not guaranteed savings), and ${greenCount} GREEN consistent entry/entries. Consistent GREEN status does not imply medical necessity or insurer approval.`;

  const explanationTe =
    annotatedItems.length === 0
      ? 'ఇంకా బిల్లు అంశాలు జోడించబడలేదు. నమూనా బిల్లును ఎంచుకోండి లేదా అంశాలను నమోదు చేయండి.'
      : `మొత్తం ${annotatedItems.length} అంశాలను పరిశీలించాము: RED (నిర్ధారించబడిన లెక్కల తేడా) — ${redFindings.length} అంశాలు (₹${confirmedArithmeticDiscrepancy.toLocaleString('en-IN')}), AMBER (వివరణ అడగవలసినవి) — ${amberFindings.length} అంశాలు, మరియు GREEN (లెక్క ప్రకారం సరిపోలినవి) — ${greenCount} అంశాలు. ఇవి గౌరవప్రదమైన తనిఖీ ప్రశ్నలు మాత్రమే, మోసం నిర్ధారణ కాదు.`;

  const editableClarificationLetter = [
    `Subject: Request for Itemized Clarification & Ledger Verification — ${hospitalName}`,
    '',
    'Dear Hospital Billing / TPA Coordination Team,',
    '',
    'Thank you for the care provided during admission. Before completing final settlement, we kindly request written clarification on the following points identified during our itemized bill review:',
    '',
    ...(redFindings.length > 0
      ? [
          '1. Confirmed Arithmetic / Ledger Reconciliation Items:',
          ...redFindings.map((f, i) => `   ${i + 1}) ${f.description}: ${f.askHospitalEn}`),
          '',
        ]
      : []),
    ...(amberFindings.length > 0
      ? [
          `${redFindings.length > 0 ? '2' : '1'}. Items Requiring Itemized Breakup / Confirmation:`,
          ...amberFindings.map((f, i) => `   ${i + 1}) ${f.description}: ${f.askHospitalEn}`),
          '',
        ]
      : []),
    'Please provide an updated itemized bill, signed pharmacy indents, and the final TPA deduction sheet (if insured). We appreciate your assistance.',
    '',
    'Sincerely,',
    '[Patient / Family Representative Name]',
  ].join('\n');

  const report = {
    billSummary: `Independently calculated item subtotal: ₹${calculatedSubtotal.toLocaleString('en-IN')} | Stated/Billed subtotal: ₹${billedSubtotal.toLocaleString('en-IN')} | Discounts: ₹${netDiscount.toLocaleString('en-IN')} | Insurance deductions: ₹${netInsurance.toLocaleString('en-IN')} | Patient calculated payable: ₹${calculatedNetPayable.toLocaleString('en-IN')}.`,
    confirmedDiscrepancies: redFindings.map((f) => `${f.description}: ${f.calculationNote}`),
    clarificationItems: amberFindings.map((f) => `${f.description} (₹${f.amount.toLocaleString('en-IN')}): ${f.detectedEn}`),
    insuranceQuestions: [
      netInsurance > 0 || (expectedInsuranceApproved && Number(expectedInsuranceApproved) > 0)
        ? 'Request the insurer/TPA Deduction Split Sheet showing item-wise payables vs non-payable exclusions.'
        : 'Confirm whether any health card (Dr. NTR Vaidya Seva / PM-JAY / CGHS / ECHS / ESIC / Employer policy) covers pre-discharge or post-discharge reimbursement.',
      'Confirm whether room tariff proportionality or co-pay deductions were applied accurately per policy wording.',
    ],
    billingQuestions: billingQuestionsEn,
    documentsToRequest: [
      'Signed & stamped final itemized bill with unit rates and quantities',
      'Detailed pharmacy consumption slip with batch numbers / return credits',
      'Timestamped laboratory & diagnostic reports matching billed panels',
      'Written clinical estimate variance note (if bill exceeded initial estimate)',
      'Final TPA pre-auth & settlement deduction sheet (if insured)',
    ],
    nextSteps: [
      'Share the respectful clarification checklist politely at the Hospital Billing / TPA desk first.',
      'Hold non-urgent balance settlement where a confirmed RED arithmetic difference exists until ledger reconciliation.',
      'If insured and an insurer deduction seems unexplained, contact the Insurer Grievance Redressal Officer (GRO) or IRDAI Bima Bharosa (155255).',
    ],
    grievanceAssistance:
      redFindings.length > 0 || amberFindings.some((a) => /insurance|package/i.test(a.categoryTag))
        ? 'If unresolved with hospital/TPA desk: AP Health Helpline 104 · PM-JAY 14555 · IRDAI Bima Bharosa 155255 (https://bimabharosa.irdai.gov.in/).'
        : 'Most clarifications are resolved amicably at the Hospital Billing / Admission Desk using itemized slips.',
    editableClarificationLetter,
  };

  return {
    items: annotatedItems,
    categoryTotals,
    initialEstimatedCost: estVal,
    estimatedAmount: estVal,
    finalBilledAmount: finalBilledDisplayed,
    billedSubtotal,
    calculatedTotal: calculatedSubtotal,
    computedSubtotal: calculatedSubtotal,
    discounts: netDiscount,
    insuranceDeductions: netInsurance,
    insuranceDeduction: netInsurance,
    patientPayableAmount: calculatedNetPayable,
    computedNetPayable: calculatedNetPayable,
    declaredTotal:
      declaredTotal !== null && declaredTotal !== '' && Number.isFinite(Number(declaredTotal))
        ? Number(declaredTotal)
        : null,
    confirmedDiscrepancyAmount: confirmedArithmeticDiscrepancy,
    clarificationItemsCount: amberFindings.length,
    clarificationAmount,
    estimateVariance,
    levelCounts: {
      RED: redFindings.length,
      AMBER: amberFindings.length,
      GREEN: greenCount,
    },
    findings,
    billingQuestionsEn,
    billingQuestionsTe,
    explanationEn,
    explanationTe,
    report,
  };
}

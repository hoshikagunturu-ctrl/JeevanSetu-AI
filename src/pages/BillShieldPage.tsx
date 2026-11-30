import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  Volume2,
  Trash2,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Calculator,
  ClipboardList,
  Mic,
  Download,
  Printer,
  Copy,
  Check,
  XCircle,
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { DemoBadge } from '../components/ui/DemoBadge';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { SYNTHETIC_BILLS } from '../data/billShieldMock';
import { analyzeHospitalBillApi } from '../services/voiceApi';
import type { BillAnalysisResponse, BillFindingLevel, SupportedLanguage } from '../types';

interface EditableBillItem {
  id: string;
  description: string;
  category: string;
  quantity: number;
  unitPrice: number;
  billedAmount: number;
  date: string;
}

function levelBadgeStyle(level: BillFindingLevel) {
  if (level === 'RED') return 'bg-rose-100 text-rose-800 border-rose-300';
  if (level === 'AMBER') return 'bg-amber-100 text-amber-900 border-amber-300';
  return 'bg-emerald-100 text-emerald-800 border-emerald-300';
}

export function BillShieldPage() {
  const navigate = useNavigate();

  const [billMode, setBillMode] = useState<'synthetic' | 'manual' | 'paste'>('synthetic');
  const [selectedBillId, setSelectedBillId] = useState<string>(SYNTHETIC_BILLS[0].id);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileIsImageOrPdf, setUploadedFileIsImageOrPdf] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [explainLang, setExplainLang] = useState<SupportedLanguage>('en');
  const [explainOpen, setExplainOpen] = useState(true);
  const [documentRemoved, setDocumentRemoved] = useState(false);

  const [editableItems, setEditableItems] = useState<EditableBillItem[]>(() =>
    SYNTHETIC_BILLS[0].items.map((it) => ({
      id: it.id,
      description: it.description,
      category: it.category,
      quantity: it.quantity,
      unitPrice: it.unitAmount,
      billedAmount: it.totalAmount,
      date: it.date,
    }))
  );
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('Diagnostics');
  const [newQty, setNewQty] = useState('1');
  const [newUnitPrice, setNewUnitPrice] = useState('');
  const [newBilledAmount, setNewBilledAmount] = useState('');

  const [rawBillText, setRawBillText] = useState(
    'ICU Bed Tariff 2 5000 12000\nComplete Blood Count 1 600 600\nComplete Blood Count 1 600 600\nOT Miscellaneous Consumables Bundle 1 9500 9500'
  );
  const [estimatedQuote, setEstimatedQuote] = useState(String(SYNTHETIC_BILLS[0].estimatedAmount ?? 5500));
  const [discountsInput, setDiscountsInput] = useState(String(SYNTHETIC_BILLS[0].discounts ?? 0));
  const [statedDiscountApplied, setStatedDiscountApplied] = useState('');
  const [insuranceDeductionInput, setInsuranceDeductionInput] = useState(
    String(SYNTHETIC_BILLS[0].insuranceDeduction ?? 0)
  );
  const [expectedInsApproved, setExpectedInsApproved] = useState('');
  const [declaredTotalInput, setDeclaredTotalInput] = useState(
    SYNTHETIC_BILLS[0].declaredTotal !== undefined && SYNTHETIC_BILLS[0].declaredTotal !== null
      ? String(SYNTHETIC_BILLS[0].declaredTotal)
      : ''
  );

  const [analysisResult, setAnalysisResult] = useState<BillAnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [clarificationLetterText, setClarificationLetterText] = useState('');
  const [copiedLetter, setCopiedLetter] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBill = useMemo(
    () => SYNTHETIC_BILLS.find((b) => b.id === selectedBillId) || SYNTHETIC_BILLS[0],
    [selectedBillId]
  );

  async function executeLiveAnalysis(payload: {
    items?: EditableBillItem[];
    rawText?: string;
    est: string;
    disc: string;
    stDisc: string;
    ins: string;
    expIns: string;
    dec: string;
    hospName: string;
  }) {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await analyzeHospitalBillApi({
        items: payload.items
          ? payload.items.map((it) => ({
              id: it.id,
              description: it.description,
              category: it.category,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              billedAmount: it.billedAmount,
              totalAmount: it.billedAmount,
              date: it.date,
            }))
          : undefined,
        rawText: payload.rawText,
        estimatedAmount: payload.est ? Number(payload.est) : null,
        discounts: payload.disc ? Number(payload.disc) : 0,
        statedDiscountApplied: payload.stDisc ? Number(payload.stDisc) : null,
        insuranceDeduction: payload.ins ? Number(payload.ins) : 0,
        expectedInsuranceApproved: payload.expIns ? Number(payload.expIns) : null,
        declaredTotal: payload.dec ? Number(payload.dec) : null,
        hospitalName: payload.hospName,
      });
      setAnalysisResult(res);
      if (res.report?.editableClarificationLetter) {
        setClarificationLetterText(res.report.editableClarificationLetter);
      }
    } catch {
      setAnalysisError('Could not connect to Bill Shield backend analyzer on port 8787.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  // Run initial synthetic demo analysis live on mount (never hard-coded!)
  useEffect(() => {
    void loadSyntheticDemo(SYNTHETIC_BILLS[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadSyntheticDemo(billId: string) {
    const bill = SYNTHETIC_BILLS.find((b) => b.id === billId) || SYNTHETIC_BILLS[0];
    setSelectedBillId(bill.id);
    setBillMode('synthetic');
    setDocumentRemoved(false);
    setUploadedFileName(null);
    setUploadedFileIsImageOrPdf(false);

    const mappedItems: EditableBillItem[] = bill.items.map((it) => ({
      id: it.id,
      description: it.description,
      category: it.category,
      quantity: it.quantity,
      unitPrice: it.unitAmount,
      billedAmount: it.totalAmount,
      date: it.date,
    }));
    setEditableItems(mappedItems);

    const est = bill.estimatedAmount !== undefined && bill.estimatedAmount !== null ? String(bill.estimatedAmount) : '';
    const disc = String(bill.discounts ?? 0);
    const stDisc = bill.statedDiscountApplied !== undefined && bill.statedDiscountApplied !== null ? String(bill.statedDiscountApplied) : '';
    const ins = String(bill.insuranceDeduction ?? 0);
    const expIns = bill.expectedInsuranceApproved !== undefined && bill.expectedInsuranceApproved !== null ? String(bill.expectedInsuranceApproved) : '';
    const dec = bill.declaredTotal !== undefined && bill.declaredTotal !== null ? String(bill.declaredTotal) : '';

    setEstimatedQuote(est);
    setDiscountsInput(disc);
    setStatedDiscountApplied(stDisc);
    setInsuranceDeductionInput(ins);
    setExpectedInsApproved(expIns);
    setDeclaredTotalInput(dec);

    await executeLiveAnalysis({
      items: mappedItems,
      est,
      disc,
      stDisc,
      ins,
      expIns,
      dec,
      hospName: bill.hospitalName,
    });
  }

  async function runCurrentWorkspaceAnalysis(overrideRawText?: string) {
    await executeLiveAnalysis({
      items: billMode === 'paste' || overrideRawText !== undefined ? undefined : editableItems,
      rawText: billMode === 'paste' || overrideRawText !== undefined ? (overrideRawText ?? rawBillText) : undefined,
      est: estimatedQuote,
      disc: discountsInput,
      stDisc: statedDiscountApplied,
      ins: insuranceDeductionInput,
      expIns: expectedInsApproved,
      dec: declaredTotalInput,
      hospName: billMode === 'synthetic' ? activeBill.hospitalName : 'Hospital Billing Counter',
    });
  }

  async function handleFileSelected(file?: File) {
    if (!file) return;
    setUploadedFileName(file.name);
    setDocumentRemoved(false);
    setExplainOpen(true);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.txt') || lower.endsWith('.csv')) {
      setUploadedFileIsImageOrPdf(false);
      try {
        const text = await file.text();
        setRawBillText(text);
        setBillMode('paste');
        await runCurrentWorkspaceAnalysis(text);
      } catch {
        setAnalysisError('Could not read selected text/CSV file locally.');
      }
    } else {
      setUploadedFileIsImageOrPdf(true);
    }
  }

  function handleAddManualItem(e: React.FormEvent) {
    e.preventDefault();
    const desc = newDesc.trim();
    const qty = Math.max(1, Number(newQty) || 1);
    const unit = Number(newUnitPrice) || 0;
    const billed = newBilledAmount ? Number(newBilledAmount) : qty * unit;
    if (!desc || billed <= 0) return;

    const updated = [
      ...editableItems,
      {
        id: `m-${Date.now()}`,
        description: desc,
        category: newCategory,
        quantity: qty,
        unitPrice: unit || Math.round(billed / qty),
        billedAmount: billed,
        date: 'Current Entry',
      },
    ];
    setEditableItems(updated);
    setNewDesc('');
    setNewQty('1');
    setNewUnitPrice('');
    setNewBilledAmount('');
  }

  function updateItemValue(id: string, field: 'quantity' | 'unitPrice' | 'billedAmount', value: number) {
    setEditableItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: Math.max(0, value) } : it))
    );
  }

  function removeLineItem(id: string) {
    setEditableItems((prev) => prev.filter((it) => it.id !== id));
  }

  function handleDownloadReport() {
    if (!analysisResult?.report) return;
    const r = analysisResult.report;
    const content = [
      'JEEVANSETU AI — BILL SHIELD ASSISTANCE REPORT (NON-DIAGNOSTIC ADMINISTRATIVE GUIDANCE)',
      `Generated: ${new Date().toISOString()}`,
      '',
      `SUMMARY: ${r.billSummary}`,
      '',
      'CONFIRMED ARITHMETIC DISCREPANCIES (RED):',
      ...(r.confirmedDiscrepancies.length ? r.confirmedDiscrepancies.map((d) => `- ${d}`) : ['- None detected']),
      '',
      'ITEMS REQUIRING CLARIFICATION (AMBER — UNCERTAIN):',
      ...(r.clarificationItems.length ? r.clarificationItems.map((c) => `- ${c}`) : ['- None detected']),
      '',
      'DOCUMENTS TO REQUEST:',
      ...r.documentsToRequest.map((d) => `- ${d}`),
      '',
      'NEXT STEPS:',
      ...r.nextSteps.map((s) => `- ${s}`),
      '',
      `GRIEVANCE ASSISTANCE: ${r.grievanceAssistance}`,
      '',
      'RESPECTFUL CLARIFICATION REQUEST LETTER:',
      clarificationLetterText || r.editableClarificationLetter,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bill-shield-report-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const categoryTotals = useMemo(() => {
    if (analysisResult) return Object.entries(analysisResult.categoryTotals).filter(([, v]) => v > 0);
    return [];
  }, [analysisResult]);

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-sunset py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-3 max-w-3xl">
              <DemoBadge label="Flagship Three-Level Bill Shield · RED / AMBER / GREEN Live Engine" />
              <h1 className="text-section-editorial text-charcoal">
                Bill Shield — <span className="italic text-gradient-sunset">Hospital Bill Intelligence</span>
              </h1>
              <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                Explore 12 realistic fictional Indian hospital demo bills or verify your own itemized charges,
                estimates, discounts, and insurance deductions. Every calculation runs live — distinguishing
                <strong> RED confirmed calculation errors</strong> from <strong>AMBER uncertain items to clarify</strong>{' '}
                and <strong>GREEN consistent entries</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {analysisResult && (
                <button
                  type="button"
                  onClick={() =>
                    navigate('/assistant', { state: { initialBillSummary: analysisResult } })
                  }
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-md hover:brightness-105 transition cursor-pointer"
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Ask Voice Assistant About This Bill</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadSyntheticDemo(SYNTHETIC_BILLS[0].id)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-4 py-2 text-xs sm:text-sm font-semibold text-charcoal hover:border-indigoDeep transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-indigoDeep" aria-hidden="true" />
                <span>Reset</span>
              </button>
              {!documentRemoved && (
                <button
                  type="button"
                  onClick={() => setDocumentRemoved(true)}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-softCoral px-4 py-2 text-xs sm:text-sm font-semibold text-charcoal hover:bg-softCoral/20 transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4 text-sunsetOrange" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Bill Shield workspace mode">
            {[
              { id: 'synthetic' as const, label: '12 Fictional Demo Bills (Editable & Live)' },
              { id: 'manual' as const, label: 'Manual Itemized Entry & Edit' },
              { id: 'paste' as const, label: 'Paste or Load .txt / .csv Bill' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={billMode === tab.id}
                onClick={() => {
                  setBillMode(tab.id);
                  setDocumentRemoved(false);
                }}
                className={`min-h-[42px] rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  billMode === tab.id
                    ? 'bg-indigoDeep text-white shadow-sm'
                    : 'bg-white border border-indigoDeep/15 text-charcoal hover:bg-warmIvory'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Demo Selector Grid + Upload Zone */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 rounded-3xl bg-white border border-indigoDeep/15 p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-widest text-indigoDeep">
                  12 Synthetic Hospital Bill Scenarios (Live-Computed via Backend)
                </p>
                <span className="text-[11px] text-charcoal/60">Fictional only · Edit values below</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1">
                {SYNTHETIC_BILLS.map((bill) => (
                  <button
                    key={bill.id}
                    type="button"
                    onClick={() => void loadSyntheticDemo(bill.id)}
                    className={`min-h-[42px] flex items-center gap-2.5 rounded-2xl px-3.5 py-2 text-left text-xs font-semibold border transition cursor-pointer ${
                      selectedBillId === bill.id && billMode === 'synthetic' && !documentRemoved
                        ? 'bg-gradient-to-r from-indigoDeep/12 via-lavender/20 to-peach/25 border-indigoDeep/40 text-indigoDeep'
                        : 'bg-warmIvory/70 border-charcoal/10 text-charcoal/80 hover:border-indigoDeep/25'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-sunsetOrange" aria-hidden="true" />
                    <span className="line-clamp-2">{bill.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* File Drop & Paste Preview */}
            <motion.div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              className={`lg:col-span-5 rounded-3xl border-2 border-dashed p-6 flex flex-col justify-between gap-4 transition-colors ${
                isDragging ? 'border-indigoDeep bg-lavender/20' : 'border-indigoDeep/25 bg-white/85'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigoDeep to-sunsetOrange text-white shadow-sm">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-sm sm:text-base text-charcoal">
                    {uploadedFileName ? `Loaded: ${uploadedFileName}` : 'Load .txt / .csv or PDF/Image'}
                  </h2>
                  <p className="text-xs text-charcoal/70 leading-relaxed">
                    .txt &amp; .csv bills parse into editable line items automatically without permanent storage.
                    For scanned PDF/photo bills, enter amounts below (client-only privacy guarantee).
                  </p>
                </div>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.csv,.pdf,.png,.jpg,.jpeg"
                  className="sr-only"
                  onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] rounded-full bg-indigoDeep px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                >
                  Select Bill File
                </button>
              </div>
            </motion.div>
          </div>

          {uploadedFileIsImageOrPdf && (
            <div className="rounded-2xl bg-peach/30 border border-sunsetOrange/40 p-4 text-xs sm:text-sm text-charcoal">
              <strong>Local Privacy Notice:</strong> Image/PDF file ({uploadedFileName}) remains strictly on your
              device and is not uploaded for remote OCR. Switch to <strong>Manual Itemized Entry &amp; Edit</strong> or{' '}
              <strong>Paste .txt / .csv</strong> to check exact calculations live.
            </div>
          )}

          {!documentRemoved && (
            <div className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm space-y-5">
              {billMode === 'paste' ? (
                <div className="space-y-2">
                  <label htmlFor="raw-bill-textarea" className="block text-xs font-bold uppercase tracking-wider text-indigoDeep">
                    Paste Redacted Bill Lines (Description Qty UnitRate BilledTotal)
                  </label>
                  <textarea
                    id="raw-bill-textarea"
                    rows={4}
                    value={rawBillText}
                    onChange={(e) => setRawBillText(e.target.value)}
                    className="w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory/60 p-3.5 text-xs sm:text-sm font-mono"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigoDeep">
                      Edit Quantities, Unit Rates &amp; Billed Amounts Live ({editableItems.length} Line Items)
                    </p>
                  </div>

                  {/* Quick Edit Existing Rows */}
                  <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                    {editableItems.map((it) => (
                      <div key={it.id} className="grid grid-cols-12 gap-2 items-center text-xs bg-warmIvory/60 p-2 rounded-xl">
                        <span className="col-span-12 sm:col-span-5 font-semibold text-charcoal truncate" title={it.description}>
                          {it.description}
                        </span>
                        <div className="col-span-3 sm:col-span-2">
                          <label className="text-[10px] text-charcoal/55 block">Qty</label>
                          <input
                            type="number"
                            value={it.quantity}
                            onChange={(e) => updateItemValue(it.id, 'quantity', Number(e.target.value))}
                            aria-label={`Quantity for ${it.description}`}
                            className="w-full rounded-lg border border-indigoDeep/20 bg-white px-2 py-1 text-xs"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <label className="text-[10px] text-charcoal/55 block">Unit ₹</label>
                          <input
                            type="number"
                            value={it.unitPrice}
                            onChange={(e) => updateItemValue(it.id, 'unitPrice', Number(e.target.value))}
                            aria-label={`Unit price for ${it.description}`}
                            className="w-full rounded-lg border border-indigoDeep/20 bg-white px-2 py-1 text-xs"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <label className="text-[10px] text-charcoal/55 block">Billed ₹</label>
                          <input
                            type="number"
                            value={it.billedAmount}
                            onChange={(e) => updateItemValue(it.id, 'billedAmount', Number(e.target.value))}
                            aria-label={`Billed amount for ${it.description}`}
                            className="w-full rounded-lg border border-indigoDeep/20 bg-white px-2 py-1 text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLineItem(it.id)}
                          aria-label={`Remove ${it.description}`}
                          className="col-span-1 flex items-center justify-center text-sunsetOrange hover:text-rose-700 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add New Line Item */}
                  <form onSubmit={handleAddManualItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-charcoal/10">
                    <input
                      type="text"
                      placeholder="New item description"
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      className="sm:col-span-4 min-h-[38px] rounded-xl border border-indigoDeep/20 px-3 text-xs"
                    />
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      aria-label="Category"
                      className="sm:col-span-2 min-h-[38px] rounded-xl border border-indigoDeep/20 px-2 text-xs bg-white"
                    >
                      {['Room & ICU', 'Consultation', 'Diagnostics', 'Medicines', 'Procedure', 'Consumables', 'Other / Administration'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={newQty}
                      onChange={(e) => setNewQty(e.target.value)}
                      className="sm:col-span-1 min-h-[38px] rounded-xl border border-indigoDeep/20 px-2 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Unit ₹"
                      value={newUnitPrice}
                      onChange={(e) => setNewUnitPrice(e.target.value)}
                      className="sm:col-span-2 min-h-[38px] rounded-xl border border-indigoDeep/20 px-2 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Billed ₹"
                      value={newBilledAmount}
                      onChange={(e) => setNewBilledAmount(e.target.value)}
                      className="sm:col-span-2 min-h-[38px] rounded-xl border border-indigoDeep/20 px-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-1 min-h-[38px] inline-flex items-center justify-center rounded-xl bg-warmIvory border border-indigoDeep/25 text-indigoDeep hover:bg-indigoDeep hover:text-white transition cursor-pointer"
                      aria-label="Add line item"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              )}

              {/* Estimate / Discounts / Insurance Deductions / Declared Final */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-charcoal/10 text-xs">
                <div>
                  <label htmlFor="bs-est" className="block font-bold text-charcoal/70 mb-1">Initial Estimate ₹</label>
                  <input id="bs-est" type="number" value={estimatedQuote} onChange={(e) => setEstimatedQuote(e.target.value)} className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 px-2.5" />
                </div>
                <div>
                  <label htmlFor="bs-disc" className="block font-bold text-charcoal/70 mb-1">Agreed Discount ₹</label>
                  <input id="bs-disc" type="number" value={discountsInput} onChange={(e) => setDiscountsInput(e.target.value)} className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 px-2.5" />
                </div>
                <div>
                  <label htmlFor="bs-st-disc" className="block font-bold text-charcoal/70 mb-1">Applied Discount ₹</label>
                  <input id="bs-st-disc" type="number" placeholder="Optional" value={statedDiscountApplied} onChange={(e) => setStatedDiscountApplied(e.target.value)} className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 px-2.5" />
                </div>
                <div>
                  <label htmlFor="bs-ins" className="block font-bold text-charcoal/70 mb-1">Ins. Credited ₹</label>
                  <input id="bs-ins" type="number" value={insuranceDeductionInput} onChange={(e) => setInsuranceDeductionInput(e.target.value)} className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 px-2.5" />
                </div>
                <div>
                  <label htmlFor="bs-exp-ins" className="block font-bold text-charcoal/70 mb-1">TPA Approved ₹</label>
                  <input id="bs-exp-ins" type="number" placeholder="Optional" value={expectedInsApproved} onChange={(e) => setExpectedInsApproved(e.target.value)} className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 px-2.5" />
                </div>
                <div>
                  <label htmlFor="bs-dec" className="block font-bold text-charcoal/70 mb-1">Printed Payable ₹</label>
                  <input id="bs-dec" type="number" placeholder="Optional" value={declaredTotalInput} onChange={(e) => setDeclaredTotalInput(e.target.value)} className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 px-2.5" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {analysisError && <p className="text-xs font-semibold text-sunsetOrange">{analysisError}</p>}
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void runCurrentWorkspaceAnalysis()}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange px-6 py-2 text-sm font-semibold text-white shadow-md hover:brightness-105 transition cursor-pointer ml-auto"
                >
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  <span>{isAnalyzing ? 'Running Three-Level Audit...' : 'Run / Re-Run Live Analysis'}</span>
                </button>
              </div>
            </div>
          )}

          {documentRemoved ? (
            <div className="rounded-3xl bg-white border border-indigoDeep/15 p-12 text-center space-y-4 shadow-sm">
              <p className="font-serif text-3xl text-charcoal">Workspace cleared.</p>
              <button
                type="button"
                onClick={() => void loadSyntheticDemo(SYNTHETIC_BILLS[0].id)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-indigoDeep px-6 py-2.5 text-sm font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore Demo 1</span>
              </button>
            </div>
          ) : analysisResult && (
            <div className="space-y-8">
              {/* Section 7 Visual Dashboard KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-3xl bg-white border border-indigoDeep/12 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/55">Initial Estimate</p>
                  <p className="font-serif text-3xl text-charcoal mt-1">
                    {analysisResult.initialEstimatedCost !== null
                      ? `₹${analysisResult.initialEstimatedCost.toLocaleString('en-IN')}`
                      : 'Not Provided'}
                  </p>
                </div>
                <div className="rounded-3xl bg-white border border-indigoDeep/12 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/55">Final Billed</p>
                  <p className="font-serif text-3xl text-charcoal mt-1">
                    <AnimatedCounter value={analysisResult.finalBilledAmount} />
                  </p>
                </div>
                <div className="rounded-3xl bg-white border border-indigoDeep/12 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigoDeep">Calculated Subtotal</p>
                  <p className="font-serif text-3xl text-indigoDeep mt-1">
                    <AnimatedCounter value={analysisResult.calculatedTotal} />
                  </p>
                </div>
                <div className="rounded-3xl bg-rose-50 border border-rose-300 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-800">RED Confirmed Error</p>
                  <p className="font-serif text-3xl text-rose-800 mt-1">
                    <AnimatedCounter value={analysisResult.confirmedDiscrepancyAmount} />
                  </p>
                </div>
                <div className="rounded-3xl bg-amber-50 border border-amber-300 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    AMBER To Clarify ({analysisResult.clarificationItemsCount})
                  </p>
                  <p className="font-serif text-3xl text-amber-900 mt-1">
                    ₹{analysisResult.clarificationAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-3xl bg-white border border-indigoDeep/12 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/55">Insurance Deduction</p>
                  <p className="font-serif text-3xl text-charcoal mt-1">
                    ₹{analysisResult.insuranceDeductions.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-3xl bg-gradient-to-br from-indigoDeep/10 to-lavender/20 border border-indigoDeep/20 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigoDeep">Calculated Net Payable</p>
                  <p className="font-serif text-3xl text-indigoDeep mt-1">
                    <AnimatedCounter value={analysisResult.patientPayableAmount} />
                  </p>
                </div>
                <div className="rounded-3xl bg-white border border-indigoDeep/12 p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/55">Estimate Variance</p>
                  <p className="font-serif text-3xl text-sunsetOrange mt-1">
                    {analysisResult.estimateVariance !== null
                      ? `${analysisResult.estimateVariance >= 0 ? '+' : ''}₹${analysisResult.estimateVariance.toLocaleString('en-IN')}`
                      : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                {/* Left 8 Cols: Full Confirmation Table, Breakdown, and Actionable Report */}
                <div className="lg:col-span-8 space-y-6">
                  {/* Three-Level Extraction & Audit Table */}
                  <div className="rounded-[2rem] bg-white border border-indigoDeep/12 shadow-editorial overflow-hidden">
                    <div className="px-6 py-5 border-b border-charcoal/10 flex flex-wrap items-center justify-between gap-3 bg-warmIvory/60">
                      <div>
                        <h2 className="font-serif text-2xl text-charcoal">
                          Itemized Confirmation &amp; Three-Level Analysis
                        </h2>
                        <p className="text-xs text-charcoal/65">
                          RED: {analysisResult.levelCounts.RED} · AMBER: {analysisResult.levelCounts.AMBER} · GREEN:{' '}
                          {analysisResult.levelCounts.GREEN} (Consistent math; not medical certification)
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-charcoal/10 text-[11px] font-bold uppercase tracking-wider text-charcoal/60 bg-warmIvory/40">
                            <th className="py-3 px-4">Item &amp; Explanation</th>
                            <th className="py-3 px-3">Category</th>
                            <th className="py-3 px-3 text-right">Qty</th>
                            <th className="py-3 px-3 text-right">Unit ₹</th>
                            <th className="py-3 px-3 text-right">Billed ₹</th>
                            <th className="py-3 px-3 text-right">Calc ₹</th>
                            <th className="py-3 px-3 text-right">Diff</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-charcoal/10">
                          {analysisResult.items.map((item, idx) => (
                            <tr
                              key={item.id || `${item.description}-${idx}`}
                              className={
                                item.status === 'RED'
                                  ? 'bg-rose-50/70'
                                  : item.status === 'AMBER'
                                    ? 'bg-amber-50/60'
                                    : 'hover:bg-warmIvory/50'
                              }
                            >
                              <td className="py-3.5 px-4 max-w-[260px]">
                                <p className="font-semibold text-charcoal">{item.description}</p>
                                <p className="text-[11px] text-charcoal/70 mt-0.5">{item.explanation}</p>
                              </td>
                              <td className="py-3.5 px-3 text-xs text-indigoDeep font-semibold">{item.category}</td>
                              <td className="py-3.5 px-3 text-right tabular-nums">{item.quantity}</td>
                              <td className="py-3.5 px-3 text-right tabular-nums">
                                ₹{item.unitPrice.toLocaleString('en-IN')}
                              </td>
                              <td className="py-3.5 px-3 text-right font-bold tabular-nums">
                                ₹{item.billedAmount.toLocaleString('en-IN')}
                              </td>
                              <td className="py-3.5 px-3 text-right tabular-nums">
                                ₹{item.calculatedAmount.toLocaleString('en-IN')}
                              </td>
                              <td className="py-3.5 px-3 text-right font-bold tabular-nums text-rose-700">
                                {item.discrepancy !== 0 ? `₹${Math.abs(item.discrepancy).toLocaleString('en-IN')}` : '—'}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${levelBadgeStyle(item.status)}`}
                                >
                                  {item.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Category Breakdown */}
                  {categoryTotals.length > 0 && (
                    <div className="rounded-3xl bg-white border border-indigoDeep/12 p-6 shadow-sm space-y-3">
                      <h3 className="font-serif text-2xl text-charcoal">Category Expense Split</h3>
                      {categoryTotals.map(([cat, amount]) => {
                        const pct = Math.min(100, Math.round((amount / Math.max(1, analysisResult.billedSubtotal)) * 100));
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>{cat}</span>
                              <span className="font-bold text-indigoDeep">₹{amount.toLocaleString('en-IN')} ({pct}%)</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-warmIvory overflow-hidden">
                              <div className="h-full rounded-full bg-gradient-to-r from-indigoDeep via-lavender to-sunsetOrange" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Section 9 Actionable Assistance Report & Editable Respectful Request Letter */}
                  <div className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-indigoDeep">
                        <ClipboardList className="h-5 w-5" aria-hidden="true" />
                        <h3 className="font-serif text-2xl text-charcoal">Bill Shield Assistance Report</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadReport}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-indigoDeep px-4 py-1.5 text-xs font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-warmIvory border border-indigoDeep/20 px-4 py-1.5 text-xs font-semibold text-indigoDeep hover:bg-peach/30 transition cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          Print
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(clarificationLetterText);
                            setCopiedLetter(true);
                            setTimeout(() => setCopiedLetter(false), 2000);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-warmIvory border border-indigoDeep/20 px-4 py-1.5 text-xs font-semibold text-charcoal hover:bg-lavender/20 transition cursor-pointer"
                        >
                          {copiedLetter ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedLetter ? 'Copied' : 'Copy Letter'}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-charcoal/80 rounded-2xl bg-warmIvory p-3.5 font-medium">
                      {analysisResult.report.billSummary}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <p className="font-bold text-indigoDeep">Documents to Request</p>
                        <ul className="list-disc pl-4 space-y-1 text-charcoal/80">
                          {analysisResult.report.documentsToRequest.map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-bold text-sunsetOrange">Recommended Next Steps</p>
                        <ul className="list-disc pl-4 space-y-1 text-charcoal/80">
                          {analysisResult.report.nextSteps.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                        <p className="text-[11px] font-semibold text-indigoDeep pt-1">
                          {analysisResult.report.grievanceAssistance}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="clarification-letter" className="block text-xs font-bold uppercase tracking-wider text-indigoDeep">
                        Editable Respectful Billing Clarification Request (Never Auto-Sent)
                      </label>
                      <textarea
                        id="clarification-letter"
                        rows={8}
                        value={clarificationLetterText}
                        onChange={(e) => setClarificationLetterText(e.target.value)}
                        className="w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory/60 p-3.5 text-xs font-mono text-charcoal"
                      />
                    </div>
                  </div>
                </div>

                {/* Right 4 Cols: Bilingual Explanation & Detailed 7-Part RED/AMBER Cards */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="rounded-[2rem] bg-mesh-indigo text-white p-6 shadow-editorial space-y-4">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-peach">
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Plain-Language Audit Summary
                    </span>
                    <button
                      type="button"
                      onClick={() => setExplainOpen((prev) => !prev)}
                      className="min-h-[42px] w-full rounded-full bg-gradient-to-r from-sunsetOrange to-peach px-5 py-2 text-xs sm:text-sm font-bold text-charcoal cursor-pointer"
                    >
                      Toggle Language Explanation
                    </button>
                    {explainOpen && (
                      <div className="space-y-3">
                        <div className="flex gap-1.5">
                          {(['en', 'te'] as const).map((code) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setExplainLang(code)}
                              className={`min-h-[36px] flex-1 rounded-full text-xs font-semibold cursor-pointer ${
                                explainLang === code ? 'bg-white text-indigoDeep' : 'bg-white/15 text-white'
                              }`}
                            >
                              {code === 'te' ? 'తెలుగు' : 'English'}
                            </button>
                          ))}
                        </div>
                        <div className={`rounded-2xl bg-black/25 border border-white/15 p-4 text-xs leading-relaxed text-white/95 ${explainLang === 'te' ? 'font-telugu' : ''}`}>
                          {explainLang === 'te' ? analysisResult.explanationTe : analysisResult.explanationEn}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Detailed Section 8 Finding Cards */}
                  <div className="space-y-3">
                    <h3 className="font-serif text-2xl text-charcoal">Flagged Findings Explained</h3>
                    {analysisResult.findings.length === 0 ? (
                      <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-5 text-xs text-emerald-900 space-y-1.5">
                        <div className="flex items-center gap-2 font-bold">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>All Entered Lines Match Arithmetic (GREEN)</span>
                        </div>
                        <p>
                          No arithmetic errors or ambiguous bundle flags detected. Always still review the signed
                          final itemized invoice and note that GREEN does not certify clinical necessity or fair price.
                        </p>
                      </div>
                    ) : (
                      analysisResult.findings.map((f) => (
                        <div
                          key={f.id}
                          className={`rounded-3xl border p-5 shadow-sm space-y-2 text-xs bg-white ${
                            f.level === 'RED' ? 'border-rose-300' : 'border-amber-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${levelBadgeStyle(f.level)}`}>
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              {f.level} · {f.confirmed ? 'Confirmed Math Error' : 'Uncertain — To Clarify'}
                            </span>
                            <span className="font-bold text-indigoDeep">₹{f.amount.toLocaleString('en-IN')}</span>
                          </div>
                          <p className="text-sm font-bold text-charcoal">{f.description}</p>
                          <p className="text-charcoal/85">
                            <strong>Detected:</strong> {explainLang === 'te' ? f.detectedTe : f.detectedEn}
                          </p>
                          <p className="text-charcoal/80">
                            <strong>Why Attention:</strong> {explainLang === 'te' ? f.whyAttentionTe : f.whyAttentionEn}
                          </p>
                          <p className="text-charcoal/80">
                            <strong>Calculation:</strong> {f.calculationNote}
                          </p>
                          <p className="text-charcoal/80">
                            <strong>Missing Info:</strong> {f.missingInfo}
                          </p>
                          <div className="rounded-xl bg-warmIvory p-2.5 text-indigoDeep font-medium">
                            <strong>Ask ({f.department}):</strong> {explainLang === 'te' ? f.askHospitalTe : f.askHospitalEn}
                          </div>
                        </div>
                      ))
                    )}

                    <div className="rounded-2xl bg-white/85 border border-indigoDeep/12 p-4 flex items-start gap-2.5 text-xs text-charcoal/75">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5" aria-hidden="true" />
                      <span>
                        Bill Shield never alleges fraud solely from unusual items. Confirmed math gaps (RED) are
                        strictly separated from items requiring clarification (AMBER).
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

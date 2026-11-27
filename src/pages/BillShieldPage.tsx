import React, { useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { DemoBadge } from '../components/ui/DemoBadge';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { SYNTHETIC_BILLS } from '../data/billShieldMock';
import type { SupportedLanguage } from '../types';

export function BillShieldPage() {
  const [selectedBillId, setSelectedBillId] = useState<string>(SYNTHETIC_BILLS[0].id);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [explainLang, setExplainLang] = useState<SupportedLanguage>('en');
  const [explainOpen, setExplainOpen] = useState(true);
  const [documentRemoved, setDocumentRemoved] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBill = useMemo(
    () => SYNTHETIC_BILLS.find((b) => b.id === selectedBillId) || SYNTHETIC_BILLS[0],
    [selectedBillId]
  );

  const totalAmount = useMemo(
    () => activeBill.items.reduce((acc, item) => acc + item.totalAmount, 0),
    [activeBill]
  );

  const flaggedItems = useMemo(
    () => activeBill.items.filter((item) => Boolean(item.flag)),
    [activeBill]
  );

  const flaggedTotal = useMemo(
    () => flaggedItems.reduce((acc, item) => acc + item.totalAmount, 0),
    [flaggedItems]
  );

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of activeBill.items) {
      map[item.category] = (map[item.category] || 0) + item.totalAmount;
    }
    return Object.entries(map);
  }, [activeBill]);

  function handleFileSelected(file?: File) {
    if (!file) return;
    setUploadedFileName(file.name);
    setDocumentRemoved(false);
    setExplainOpen(true);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  }

  function handleRemoveDocument() {
    setUploadedFileName(null);
    setDocumentRemoved(true);
  }

  function handleReset() {
    setUploadedFileName(null);
    setDocumentRemoved(false);
    setSelectedBillId(SYNTHETIC_BILLS[0].id);
    setExplainLang('en');
    setExplainOpen(true);
  }

  const plainExplanation =
    explainLang === 'te'
      ? activeBill.summaryPlainTe
      : explainLang === 'hi'
        ? activeBill.summaryPlainHi
        : activeBill.summaryPlainEn;

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-sunset py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-3 max-w-2xl">
              <DemoBadge label="Bill Shield Synthetic Demo · Files Stay Locally in Your Browser" />
              <h1 className="text-section-editorial text-charcoal">
                Bill Shield — <span className="italic text-gradient-sunset">Understand Every Rupee</span>
              </h1>
              <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                Preview how JeevanSetu organizes itemized hospital expenses and highlights potential
                duplicate entries or bundled charges to clarify politely with the billing desk.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-4 py-2 text-sm font-semibold text-charcoal hover:border-indigoDeep transition cursor-pointer shadow-sm"
              >
                <RotateCcw className="h-4 w-4 text-indigoDeep" aria-hidden="true" />
                <span>Reset Demo</span>
              </button>
              {!documentRemoved && (
                <button
                  type="button"
                  onClick={handleRemoveDocument}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-softCoral px-4 py-2 text-sm font-semibold text-charcoal hover:bg-softCoral/20 transition cursor-pointer shadow-sm"
                >
                  <Trash2 className="h-4 w-4 text-sunsetOrange" aria-hidden="true" />
                  <span>Remove Document</span>
                </button>
              )}
            </div>
          </div>

          {/* Drag-and-Drop Upload Zone + Sample Bill Switcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <motion.div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              animate={{ scale: isDragging ? 1.01 : 1 }}
              className={`lg:col-span-7 rounded-3xl border-2 border-dashed p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 transition-colors ${
                isDragging
                  ? 'border-indigoDeep bg-lavender/20'
                  : 'border-indigoDeep/25 bg-white/85'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigoDeep via-royalPurple to-sunsetOrange text-white shadow-md">
                  <UploadCloud className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-base sm:text-lg text-charcoal">
                    {uploadedFileName
                      ? `Local Preview Loaded: ${uploadedFileName}`
                      : 'Drop a sample hospital bill here (Local Preview Only)'}
                  </h2>
                  <p className="text-xs sm:text-sm text-charcoal/70">
                    Nothing is uploaded or transmitted externally in Phase 1. Selecting a file previews
                    our synthetic analysis interface locally.
                  </p>
                </div>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="sr-only"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] whitespace-nowrap rounded-full bg-indigoDeep px-5 py-2.5 text-sm font-semibold text-white hover:bg-royalPurple transition cursor-pointer shadow-sm"
                >
                  Select File
                </button>
              </div>
            </motion.div>

            {/* Sample Selector */}
            <div className="lg:col-span-5 rounded-3xl gradient-border-card p-6 flex flex-col justify-between gap-4 shadow-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-indigoDeep mb-2">
                  Synthetic Sample Statements
                </p>
                <div className="space-y-2">
                  {SYNTHETIC_BILLS.map((bill) => (
                    <button
                      key={bill.id}
                      type="button"
                      onClick={() => {
                        setSelectedBillId(bill.id);
                        setDocumentRemoved(false);
                        setUploadedFileName(null);
                      }}
                      className={`w-full min-h-[44px] flex items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                        selectedBillId === bill.id && !documentRemoved
                          ? 'bg-gradient-to-r from-indigoDeep/10 via-lavender/20 to-peach/25 border-indigoDeep/35 text-indigoDeep'
                          : 'bg-warmIvory border-charcoal/10 text-charcoal/80 hover:border-indigoDeep/25'
                      }`}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-sunsetOrange" aria-hidden="true" />
                      <span>{bill.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {documentRemoved ? (
            <div className="rounded-3xl bg-white border border-indigoDeep/15 p-12 text-center space-y-4 shadow-sm">
              <p className="font-serif text-3xl text-charcoal">Document cleared from workspace.</p>
              <p className="text-sm text-charcoal/70">
                Select a file above or restore a synthetic sample hospital bill to continue exploring
                Bill Shield.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-indigoDeep px-6 py-2.5 text-sm font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore Sample Bill</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left 8 Cols: Sample Bill Preview & Itemized Expense Table */}
              <div className="lg:col-span-8 space-y-6">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-3xl bg-white border border-indigoDeep/12 p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-charcoal/55">
                      Illustrative Bill Total
                    </p>
                    <p className="font-serif text-4xl text-charcoal mt-1">
                      <AnimatedCounter value={totalAmount} />
                    </p>
                  </div>
                  <div className="rounded-3xl bg-gradient-to-br from-peach/35 to-softCoral/25 border border-sunsetOrange/30 p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-sunsetOrange">
                      Items to Clarify (Demo)
                    </p>
                    <p className="font-serif text-4xl text-indigoDeep mt-1">
                      <AnimatedCounter value={flaggedTotal} />
                    </p>
                  </div>
                  <div className="rounded-3xl bg-white border border-indigoDeep/12 p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-charcoal/55">
                      Clarification Prompts
                    </p>
                    <p className="font-serif text-4xl text-royalPurple mt-1">
                      {flaggedItems.length} Items
                    </p>
                  </div>
                </div>

                {/* Clean Readable Itemized Expense Table */}
                <div className="rounded-[2rem] bg-white border border-indigoDeep/12 shadow-editorial overflow-hidden">
                  <div className="px-6 py-5 border-b border-charcoal/10 flex flex-wrap items-center justify-between gap-3 bg-warmIvory/60">
                    <div>
                      <h2 className="font-serif text-2xl text-charcoal">
                        {activeBill.hospitalName}
                      </h2>
                      <p className="text-xs text-charcoal/65">
                        {activeBill.patientAlias} · {activeBill.admissionPeriod} ·{' '}
                        {activeBill.billNumber}
                      </p>
                    </div>
                    <span className="rounded-full bg-indigoDeep/10 text-indigoDeep px-3 py-1 text-xs font-bold">
                      Synthetic Statement
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-charcoal/10 text-[11px] font-bold uppercase tracking-wider text-charcoal/60 bg-warmIvory/40">
                          <th className="py-3.5 px-5">Category & Description</th>
                          <th className="py-3.5 px-4">Date</th>
                          <th className="py-3.5 px-4 text-right">Qty</th>
                          <th className="py-3.5 px-5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-charcoal/10 text-sm">
                        {activeBill.items.map((item) => (
                          <tr
                            key={item.id}
                            className={item.flag ? 'bg-peach/18' : 'hover:bg-warmIvory/50'}
                          >
                            <td className="py-4 px-5">
                              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                                <span className="text-[11px] font-bold uppercase tracking-wide text-indigoDeep">
                                  {item.category}
                                </span>
                                {item.flag && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-sunsetOrange/15 text-sunsetOrange px-2.5 py-0.5 text-[11px] font-bold">
                                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                    Clarify at Desk
                                  </span>
                                )}
                              </div>
                              <p className="font-medium text-charcoal">{item.description}</p>
                            </td>
                            <td className="py-4 px-4 text-xs text-charcoal/65 whitespace-nowrap">
                              {item.date}
                            </td>
                            <td className="py-4 px-4 text-right tabular-nums text-charcoal/75">
                              {item.quantity}
                            </td>
                            <td className="py-4 px-5 text-right font-bold tabular-nums text-charcoal">
                              ₹{item.totalAmount.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Illustrative Category Breakdown */}
                <div className="rounded-3xl bg-white border border-indigoDeep/12 p-6 shadow-sm space-y-4">
                  <h3 className="font-serif text-2xl text-charcoal">
                    Illustrative Expense Breakdown
                  </h3>
                  <div className="space-y-3">
                    {categoryTotals.map(([cat, amount]) => {
                      const pct = Math.round((amount / totalAmount) * 100);
                      return (
                        <div key={cat} className="space-y-1.5">
                          <div className="flex justify-between text-xs sm:text-sm font-medium">
                            <span className="text-charcoal">{cat}</span>
                            <span className="tabular-nums font-bold text-indigoDeep">
                              ₹{amount.toLocaleString('en-IN')} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-warmIvory overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigoDeep via-lavender to-sunsetOrange"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right 4 Cols: Potential Discrepancy Cards & Explain in My Language */}
              <div className="lg:col-span-4 space-y-6">
                {/* Explain in My Language Card */}
                <div className="rounded-[2rem] bg-mesh-indigo text-white p-6 shadow-editorial space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-peach">
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Plain-Language Summary
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExplainOpen((prev) => !prev)}
                    className="min-h-[44px] w-full rounded-full bg-gradient-to-r from-sunsetOrange to-peach px-5 py-2.5 text-sm font-bold text-charcoal shadow-md hover:brightness-105 transition cursor-pointer"
                  >
                    Explain in my language
                  </button>

                  {explainOpen && (
                    <div className="space-y-3 pt-1">
                      <div className="flex gap-1.5">
                        {(['en', 'te', 'hi'] as const).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setExplainLang(code)}
                            className={`min-h-[38px] flex-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                              explainLang === code
                                ? 'bg-white text-indigoDeep'
                                : 'bg-white/12 text-white/85 hover:bg-white/20'
                            }`}
                          >
                            {code === 'te' ? 'తెలుగు' : code === 'hi' ? 'हिन्दी' : 'English'}
                          </button>
                        ))}
                      </div>

                      <div
                        className={`rounded-2xl bg-black/25 border border-white/15 p-4 text-xs sm:text-sm leading-relaxed text-white/90 ${
                          explainLang === 'te'
                            ? 'font-telugu'
                            : explainLang === 'hi'
                              ? 'font-hindi'
                              : ''
                        }`}
                      >
                        {plainExplanation}
                      </div>
                    </div>
                  )}
                </div>

                {/* Potential Discrepancy Cards */}
                <div className="space-y-3">
                  <h3 className="font-serif text-2xl text-charcoal">
                    Items Worth Clarifying
                  </h3>
                  {flaggedItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-3xl bg-white border border-sunsetOrange/30 p-5 shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sunsetOrange">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          Question for Billing Counter
                        </span>
                        <span className="text-sm font-bold tabular-nums text-indigoDeep">
                          ₹{item.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-charcoal">{item.description}</p>
                      <p className="text-xs text-charcoal/75 leading-relaxed">{item.flagNote}</p>
                    </div>
                  ))}

                  <div className="rounded-2xl bg-white/85 border border-indigoDeep/12 p-4 flex items-start gap-2.5 text-xs text-charcoal/75">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5" aria-hidden="true" />
                    <span>
                      Bill Shield highlights entries for polite administrative verification only. It
                      does not assert confirmed hospital billing errors or guaranteed refunds.
                    </span>
                  </div>

                  {uploadedFileName && (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-2.5 text-xs text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        File <strong>{uploadedFileName}</strong> previewed locally only — never sent
                        to any server.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

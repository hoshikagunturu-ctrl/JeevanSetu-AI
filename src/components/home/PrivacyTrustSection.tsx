import { ShieldCheck, FileWarning, LockKeyhole, Scale } from 'lucide-react';
import { JaaliDivider } from '../brand/GeometricMotifs';

const TRUST_PILLARS = [
  {
    icon: Scale,
    title: 'Administrative Guidance Only',
    detail:
      'JeevanSetu AI provides healthcare financial and administrative guidance. It never diagnoses medical conditions or recommends treatments.',
  },
  {
    icon: FileWarning,
    title: 'No Guaranteed Outcomes',
    detail:
      'We do not guarantee government scheme eligibility, insurance approvals, or billing savings. Official verification at authorized offices is required.',
  },
  {
    icon: LockKeyhole,
    title: 'Zero Confidential IDs Needed',
    detail:
      'Never enter Aadhaar numbers, ABHA IDs, or private patient medical records. Phase 1 uses fictional patient profiles and synthetic bills only.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Future API Design',
    detail:
      'API keys are never exposed in frontend code. Server-side environment handling is structured separately for Phases 2–5.',
  },
];

export function PrivacyTrustSection() {
  return (
    <section id="trust" className="relative py-16 sm:py-24 bg-warmIvory">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <JaaliDivider className="mb-10" />

        <div className="rounded-[2rem] gradient-border-card p-7 sm:p-11 shadow-editorial">
          <div className="max-w-2xl space-y-3 mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigoDeep">
              PRIVACY, SAFETY & BOUNDARIES
            </p>
            <h2 className="text-feature-editorial sm:text-4xl text-charcoal">
              Built on clear boundaries and{' '}
              <span className="italic text-gradient-sunset">family trust.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl bg-warmIvory/85 border border-indigoDeep/10 p-5 space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigoDeep/12 via-lavender/25 to-peach/30 text-indigoDeep">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-base text-charcoal">{pillar.title}</h3>
                  <p className="text-xs sm:text-sm text-charcoal/75 leading-relaxed">
                    {pillar.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

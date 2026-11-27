import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { JeevanSetuLogo } from '../brand/JeevanSetuLogo';

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-indigoDeep/10 bg-mesh-aurora">
      <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand & Mission */}
          <div className="lg:col-span-5 space-y-5">
            <JeevanSetuLogo showTagline />
            <p className="max-w-md text-sm leading-relaxed text-charcoal/75">
              JeevanSetu AI is a multilingual, voice-first healthcare financial and administrative
              assistance platform built for Indian families. Language, literacy, and paperwork
              should never stand between a family and the support they need.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-indigoDeep/12 px-4 py-2 text-xs font-semibold text-indigoDeep">
              <ShieldCheck className="h-4 w-4 text-sunsetOrange" aria-hidden="true" />
              <span>Phase 1 Frontend Demonstration · No Sensitive IDs Collected</span>
            </div>
          </div>

          {/* Product Navigation */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-indigoDeep">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-charcoal/80">
              <li>
                <Link to="/#hero" className="hover:text-indigoDeep transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/#mission" className="hover:text-indigoDeep transition-colors">
                  Our Mission
                </Link>
              </li>
              <li>
                <Link to="/#features" className="hover:text-indigoDeep transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-indigoDeep transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          {/* Interactive Tools */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-indigoDeep">
              Application Modules
            </h3>
            <ul className="space-y-2.5 text-sm text-charcoal/80">
              <li>
                <Link to="/assistant" className="hover:text-indigoDeep transition-colors font-medium">
                  Multilingual Voice Playground →
                </Link>
              </li>
              <li>
                <Link to="/financial-aid" className="hover:text-indigoDeep transition-colors font-medium">
                  Financial Aid Discovery →
                </Link>
              </li>
              <li>
                <Link to="/bill-shield" className="hover:text-indigoDeep transition-colors font-medium">
                  Bill Shield — Hospital Bill Analysis →
                </Link>
              </li>
            </ul>

            <div className="rounded-2xl bg-white/75 border border-lavender/35 p-4 text-xs leading-relaxed text-charcoal/75">
              <strong className="text-charcoal font-semibold block mb-1">
                Healthcare Assistance Disclaimer
              </strong>
              JeevanSetu AI provides financial and administrative guidance only. It does not offer
              medical diagnosis, prescriptions, or treatment advice, and does not guarantee scheme
              eligibility or billing savings. Always verify details with authorized hospital and
              government offices.
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-charcoal/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-charcoal/65">
          <p>
            JeevanSetu AI — <span className="italic font-serif text-sm text-charcoal">Protecting families beyond treatment.</span>
          </p>
          <p>Privacy-first architecture · Synthetic demonstration data only</p>
        </div>
      </div>
    </footer>
  );
}

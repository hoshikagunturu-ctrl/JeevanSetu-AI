import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Globe, ArrowUpRight, Mic } from 'lucide-react';
import { JeevanSetuLogo } from '../brand/JeevanSetuLogo';
import { GradientButton } from '../ui/GradientButton';
import { useLanguage } from '../../context/LanguageContext';
import type { SupportedLanguage } from '../../types';

const SECTION_LINKS = [
  { id: 'hero', label: 'Home', hash: '#hero' },
  { id: 'mission', label: 'Our Mission', hash: '#mission' },
  { id: 'features', label: 'Features', hash: '#features' },
  { id: 'how-it-works', label: 'How It Works', hash: '#how-it-works' },
];

const LANG_OPTIONS: { code: SupportedLanguage; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'te', short: 'తె', name: 'తెలుగు' },
  { code: 'hi', short: 'हि', name: 'हिन्दी' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const { language, setLanguage, languageLabel } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);

      if (!isHome) return;
      const scrollPos = window.scrollY + 140;
      let current = 'hero';
      for (const item of SECTION_LINKS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= scrollPos) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  useEffect(() => {
    setMobileOpen(false);
    setLangMenuOpen(false);
  }, [location.pathname, location.hash]);

  function handleSectionClick(id: string) {
    setMobileOpen(false);
    if (isHome) {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveSection(id);
      }
    } else {
      navigate(`/#${id}`);
      setTimeout(() => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  }

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-warmIvory/88 backdrop-blur-xl border-b border-indigoDeep/10 shadow-[0_8px_32px_-12px_rgba(64,56,173,0.12)]'
          : 'bg-warmIvory/55 backdrop-blur-md border-b border-transparent'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-20"
      >
        {/* Brand Wordmark */}
        <Link
          to="/"
          onClick={() => isHome && window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="min-h-[44px] flex items-center"
          aria-label="JeevanSetu AI Home"
        >
          <JeevanSetuLogo />
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden lg:flex items-center gap-1">
          {SECTION_LINKS.map((item) => {
            const isActive = isHome && activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionClick(item.id)}
                className={`group relative min-h-[44px] px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer ${
                  isActive ? 'text-indigoDeep font-semibold' : 'text-charcoal/75 hover:text-charcoal'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute left-4 right-4 bottom-2 h-[2px] rounded-full bg-gradient-to-r from-indigoDeep via-lavender to-sunsetOrange transition-transform duration-300 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}

          <div className="mx-2 h-5 w-px bg-charcoal/12" aria-hidden="true" />

          {/* Quick Page Links */}
          <Link
            to="/demos"
            className={`group relative min-h-[44px] inline-flex items-center px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/demos'
                ? 'text-indigoDeep font-semibold'
                : 'text-charcoal/70 hover:text-charcoal'
            }`}
          >
            Demos
            <span
              aria-hidden="true"
              className={`absolute left-3 right-3 bottom-2 h-[2px] rounded-full bg-gradient-to-r from-indigoDeep to-sunsetOrange transition-transform duration-300 origin-left ${
                location.pathname === '/demos' ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </Link>
          <Link
            to="/financial-aid"
            className={`group relative min-h-[44px] inline-flex items-center px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/financial-aid'
                ? 'text-indigoDeep font-semibold'
                : 'text-charcoal/70 hover:text-charcoal'
            }`}
          >
            Financial Aid
            <span
              aria-hidden="true"
              className={`absolute left-3 right-3 bottom-2 h-[2px] rounded-full bg-gradient-to-r from-sunsetOrange to-peach transition-transform duration-300 origin-left ${
                location.pathname === '/financial-aid' ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </Link>
          <Link
            to="/bill-shield"
            className={`group relative min-h-[44px] inline-flex items-center px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/bill-shield'
                ? 'text-indigoDeep font-semibold'
                : 'text-charcoal/70 hover:text-charcoal'
            }`}
          >
            Bill Shield
            <span
              aria-hidden="true"
              className={`absolute left-3 right-3 bottom-2 h-[2px] rounded-full bg-gradient-to-r from-lavender to-softCoral transition-transform duration-300 origin-left ${
                location.pathname === '/bill-shield' ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </Link>
        </div>

        {/* Right Controls: Language Selector & Try JeevanSetu CTA */}
        <div className="hidden lg:flex items-center gap-3">
          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-label="Select display language"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-indigoDeep/15 bg-white/80 px-3.5 py-2 text-sm font-medium text-charcoal hover:border-royalPurple/40 transition-colors cursor-pointer"
            >
              <Globe className="h-4 w-4 text-indigoDeep" aria-hidden="true" />
              <span>{languageLabel}</span>
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2 w-44 rounded-2xl border border-indigoDeep/12 bg-white p-1.5 shadow-editorial"
                  role="menu"
                >
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLanguage(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full min-h-[44px] flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer ${
                        language === opt.code
                          ? 'bg-gradient-to-r from-indigoDeep/10 via-lavender/20 to-peach/20 text-indigoDeep font-semibold'
                          : 'text-charcoal/80 hover:bg-warmIvory'
                      }`}
                    >
                      <span>{opt.name}</span>
                      <span className="text-xs font-bold text-charcoal/50">{opt.short}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <GradientButton to="/assistant" variant="primary" size="md">
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Try JeevanSetu</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </GradientButton>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const order: SupportedLanguage[] = ['en', 'te', 'hi'];
              const next = order[(order.indexOf(language) + 1) % order.length];
              setLanguage(next);
            }}
            aria-label="Cycle language"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-indigoDeep/15 bg-white/80 px-3 text-xs font-bold text-indigoDeep"
          >
            {LANG_OPTIONS.find((l) => l.code === language)?.short}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-indigoDeep/15 bg-white/85 text-charcoal"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden border-b border-indigoDeep/10 bg-warmIvory/95 backdrop-blur-xl"
          >
            <div className="mx-auto max-w-7xl px-4 py-5 space-y-2">
              {SECTION_LINKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSectionClick(item.id)}
                  className="w-full min-h-[44px] flex items-center justify-between rounded-2xl px-4 py-2.5 text-left text-base font-medium text-charcoal hover:bg-white transition-colors"
                >
                  <span>{item.label}</span>
                </button>
              ))}

              <div className="pt-2 border-t border-charcoal/10 grid grid-cols-3 gap-2">
                <Link
                  to="/demos"
                  className="min-h-[44px] flex items-center justify-center rounded-2xl border border-indigoDeep/20 bg-white px-3 py-2.5 text-sm font-semibold text-indigoDeep"
                >
                  Demos
                </Link>
                <Link
                  to="/financial-aid"
                  className="min-h-[44px] flex items-center justify-center rounded-2xl border border-sunsetOrange/30 bg-peach/20 px-3 py-2.5 text-sm font-semibold text-charcoal"
                >
                  Financial Aid
                </Link>
                <Link
                  to="/bill-shield"
                  className="min-h-[44px] flex items-center justify-center rounded-2xl border border-lavender/40 bg-lavender/15 px-3 py-2.5 text-sm font-semibold text-charcoal"
                >
                  Bill Shield
                </Link>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    className={`flex-1 min-h-[44px] rounded-xl text-sm font-medium border transition-colors ${
                      language === opt.code
                        ? 'border-indigoDeep bg-indigoDeep text-white'
                        : 'border-charcoal/10 bg-white text-charcoal'
                    }`}
                  >
                    {opt.name}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <GradientButton to="/assistant" variant="primary" size="lg" className="w-full">
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Try JeevanSetu</span>
                </GradientButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

import { Sparkles } from 'lucide-react';

interface DemoBadgeProps {
  label?: string;
  tone?: 'light' | 'dark';
}

export function DemoBadge({
  label = 'Phase 1 Interactive Demonstration — Simulated Output',
  tone = 'light',
}: DemoBadgeProps) {
  const classes =
    tone === 'dark'
      ? 'bg-white/10 text-peach border-white/20'
      : 'bg-indigoDeep/[0.06] text-indigoDeep border-indigoDeep/15';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide ${classes}`}
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0 text-sunsetOrange" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

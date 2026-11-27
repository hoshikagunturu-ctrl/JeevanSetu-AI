import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

interface GradientButtonProps {
  children: React.ReactNode;
  to?: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'warm';
  size?: 'md' | 'lg';
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  ariaLabel?: string;
}

export function GradientButton({
  children,
  to,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  ariaLabel,
}: GradientButtonProps) {
  const sizeClasses =
    size === 'lg'
      ? 'min-h-[48px] px-7 py-3.5 text-base'
      : 'min-h-[44px] px-5 py-2.5 text-sm';

  const variantClasses =
    variant === 'primary'
      ? 'text-white bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange bg-[length:180%_180%] bg-left hover:bg-right shadow-glow-indigo/60'
      : variant === 'warm'
        ? 'text-charcoal bg-gradient-to-r from-sunsetOrange via-softCoral to-peach bg-[length:180%_180%] bg-left hover:bg-right shadow-glow-sunset/50'
        : 'text-charcoal bg-white/85 hover:bg-white border border-indigoDeep/20 hover:border-royalPurple/45 shadow-sm';

  const baseClass = `group relative inline-flex items-center justify-center gap-2.5 rounded-full font-semibold tracking-tight transition-all duration-300 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`;

  const content = (
    <motion.span
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className="inline-flex items-center justify-center gap-2.5"
    >
      {children}
    </motion.span>
  );

  if (to) {
    return (
      <Link to={to} aria-label={ariaLabel} className={baseClass}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={baseClass}
    >
      {content}
    </button>
  );
}

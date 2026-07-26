import type { ReactNode } from 'react';

type ButtonVariant = 'primary' | 'cart' | 'outline';

interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  variant?: ButtonVariant;
  block?: boolean;
  className?: string;
}

const BASE =
  'inline-flex items-center justify-center gap-2 font-bold rounded-pill cursor-pointer transition-[transform,box-shadow,background-color,border-color] duration-150 active:scale-[0.97]';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-brand-contrast shadow-sm hover:bg-brand-hover hover:-translate-y-px',
  cart: 'bg-brand text-brand-contrast hover:bg-brand-hover hover:-translate-y-px',
  outline: 'border border-line bg-transparent text-ink hover:border-brand hover:text-brand',
};

export function Button({ children, onClick, variant = 'primary', block = false, className = '' }: ButtonProps) {
  const size = block
    ? 'w-full px-4 py-4 text-base'
    : variant === 'primary'
      ? 'px-6 py-3'
      : 'px-4 py-2.5 text-[0.9rem]';

  return (
    <button type="button" onClick={onClick} className={`${BASE} ${VARIANT[variant]} ${size} ${className}`}>
      {children}
    </button>
  );
}

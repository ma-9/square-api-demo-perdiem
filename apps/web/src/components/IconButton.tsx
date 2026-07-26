import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type IconButtonTone = 'outline' | 'floating';
export type IconButtonSize = 'sm' | 'md' | 'lg';

const TONE: Record<IconButtonTone, string> = {
  outline:
    'border border-line bg-surface text-ink-soft hover:text-brand hover:border-brand hover:-translate-y-px hover:shadow-sm',
  floating:
    'border-0 bg-[color-mix(in_srgb,var(--surface)_90%,transparent)] text-ink-soft shadow-[0_2px_8px_rgb(0_0_0/18%)] backdrop-blur-sm hover:scale-110 hover:text-heart',
};

const SIZE: Record<IconButtonSize, string> = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-[52px] h-[52px]',
};

interface IconButtonProps extends Pick<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  label: string;
  onClick: () => void;
  children: ReactNode;
  tone?: IconButtonTone;
  size?: IconButtonSize;
  className?: string;
}

/** Circular, icon-only button. The icon is decorative; `label` names the action. */
export function IconButton({
  label,
  onClick,
  children,
  tone = 'outline',
  size = 'md',
  className = '',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`inline-grid place-items-center rounded-full cursor-pointer transition-[transform,color,border-color,box-shadow] duration-150 ${TONE[tone]} ${SIZE[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

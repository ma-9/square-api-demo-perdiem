import type { ReactNode } from 'react';

interface StateLayoutProps {
  children: ReactNode;
  role?: 'alert';
}

/** Centred, vertically-generous wrapper shared by the empty and error states. */
export function StateLayout({ children, role }: StateLayoutProps) {
  return (
    <div
      role={role}
      className="mx-auto flex min-h-[56vh] max-w-[460px] animate-fadeUp flex-col items-center justify-center px-4 py-12 text-center text-muted"
    >
      {children}
    </div>
  );
}

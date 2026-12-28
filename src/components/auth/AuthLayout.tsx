import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/shared/BrandLogo';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[var(--surface-bg)] text-[var(--text-main)]">
      <div
        className="bg-subtle-grid pointer-events-none fixed inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_35%,transparent_100%)]"
        aria-hidden="true"
      />

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="Back to StudySprint home" className="rounded-lg">
          <BrandLogo />
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md">
          <div className="card-elevated rounded-2xl p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-[var(--text-main)]">{title}</h1>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
            </div>
            {children}
          </div>
          {footer && <div className="mt-5 text-center text-sm text-[var(--text-muted)]">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

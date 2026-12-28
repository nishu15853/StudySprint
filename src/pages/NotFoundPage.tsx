import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--surface-bg)] px-4 text-center">
      <BrandLogo />
      <p className="mt-8 font-mono text-xs font-semibold uppercase tracking-widest text-[#6C5CE7]">
        404 · Not found
      </p>
      <h1 className="mt-2 text-3xl font-bold text-[var(--text-main)]">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-[var(--text-muted)]">
        That route does not exist inside StudySprint. Head back to the landing page or open your
        workspace dashboard.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/">
          <Button variant="outline">Landing page</Button>
        </Link>
        <Link to="/dashboard">
          <Button>Open Workspace</Button>
        </Link>
      </div>
    </div>
  );
}

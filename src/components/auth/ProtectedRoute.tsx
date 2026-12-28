import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface ProtectedRouteProps {
  children: ReactNode;
  allowGuest?: boolean;
}

export function ProtectedRoute({ children, allowGuest = false }: ProtectedRouteProps) {
  const { status, isGuestMode } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--surface-bg)] text-[var(--text-muted)]">
        <Loader2 className="h-6 w-6 animate-spin text-[#6C5CE7]" aria-hidden="true" />
        <p className="text-sm font-medium">Checking your session…</p>
      </div>
    );
  }

  if (status === 'authenticated') {
    return <>{children}</>;
  }

  if (allowGuest && isGuestMode) {
    return <>{children}</>;
  }

  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

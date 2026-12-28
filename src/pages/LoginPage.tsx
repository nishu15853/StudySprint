import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, LogIn } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';

export function LoginPage() {
  const { login, enterGuestMode, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const from =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? (location.state as { from: string }).from
      : '/dashboard';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearSessionNotice();
    setError(null);
    setFieldErrors({});

    const nextFieldErrors: Record<string, string[]> = {};
    if (!email.trim()) nextFieldErrors.email = ['Email is required.'];
    if (!password) nextFieldErrors.password = ['Password is required.'];
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from === '/login' || from === '/register' ? '/dashboard' : from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestMode = () => {
    enterGuestMode();
    navigate('/dashboard');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in with your StudySprint account to access your profile and isolated workspace."
      footer={
        <>
          Don’t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#6C5CE7] hover:underline">
            Create one
          </Link>
        </>
      }
    >
      {(error || sessionNotice) && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error ?? sessionNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: [] }));
            }}
            aria-invalid={Boolean(fieldErrors.email?.length)}
            aria-describedby={fieldErrors.email?.length ? 'login-email-error' : undefined}
            placeholder="you@university.edu"
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
          {fieldErrors.email?.[0] && (
            <p id="login-email-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.email[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: [] }));
            }}
            aria-invalid={Boolean(fieldErrors.password?.length)}
            aria-describedby={fieldErrors.password?.length ? 'login-password-error' : undefined}
            placeholder="Enter your password"
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
          {fieldErrors.password?.[0] && (
            <p id="login-password-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.password[0]}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign in
            </>
          )}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--border-color)]" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Or
        </span>
        <div className="h-px flex-1 bg-[var(--border-color)]" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="md"
        className="w-full justify-center"
        onClick={handleGuestMode}
      >
        Continue in Guest Mode (local-only)
      </Button>
      <p className="mt-2.5 text-center text-[11px] text-[var(--text-muted)]">
        Guest Mode keeps your revision topics in this browser only and does not attach them to an
        account.
      </p>
    </AuthLayout>
  );
}

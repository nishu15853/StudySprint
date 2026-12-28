import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Loader2, UserPlus } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';
import { cn } from '@/utils/cn';

function evaluatePasswordStrength(password: string) {
  const checks = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Contains a lowercase letter', met: /[a-z]/.test(password) },
    { label: 'Contains an uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'Contains a number', met: /\d/.test(password) },
  ];
  const score = checks.filter((c) => c.met).length;
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  const color =
    score <= 1
      ? 'bg-rose-500'
      : score === 2
        ? 'bg-amber-500'
        : score === 3
          ? 'bg-[#6C5CE7]'
          : 'bg-emerald-500';
  return { checks, score, label, color };
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const nextFieldErrors: Record<string, string[]> = {};
    if (name.trim().length < 2) nextFieldErrors.name = ['Name must be at least 2 characters long.'];
    if (!email.trim()) nextFieldErrors.email = ['Email is required.'];
    if (strength.score < 4) {
      nextFieldErrors.password = [
        'Use at least 8 characters with uppercase, lowercase, and a number.',
      ];
    }
    if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = ['Passwords do not match.'];
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to create your account right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start with a fresh, isolated StudySprint account backed by secure cookie sessions."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#6C5CE7] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Full name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: [] }));
            }}
            aria-invalid={Boolean(fieldErrors.name?.length)}
            aria-describedby={fieldErrors.name?.length ? 'register-name-error' : undefined}
            placeholder="Alex Sharma"
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
          {fieldErrors.name?.[0] && (
            <p id="register-name-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.name[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Email address
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: [] }));
            }}
            aria-invalid={Boolean(fieldErrors.email?.length)}
            aria-describedby={fieldErrors.email?.length ? 'register-email-error' : undefined}
            placeholder="you@university.edu"
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
          {fieldErrors.email?.[0] && (
            <p id="register-email-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.email[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Password
          </label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: [] }));
            }}
            aria-invalid={Boolean(fieldErrors.password?.length)}
            aria-describedby={
              fieldErrors.password?.length ? 'register-password-error' : 'password-strength-hint'
            }
            placeholder="Create a strong password"
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />

          {password.length > 0 && (
            <div id="password-strength-hint" className="mt-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="grid flex-1 grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={cn(
                        'h-1.5 rounded-full transition-colors',
                        strength.score >= level ? strength.color : 'bg-[var(--surface-subtle)]',
                      )}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {strength.label}
                </span>
              </div>
              <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {strength.checks.map((check) => (
                  <li
                    key={check.label}
                    className={cn(
                      'flex items-center gap-1.5 text-[11px]',
                      check.met ? 'text-emerald-600' : 'text-[var(--text-muted)]',
                    )}
                  >
                    <Check
                      className={cn('h-3 w-3 shrink-0', check.met ? 'opacity-100' : 'opacity-30')}
                      aria-hidden="true"
                    />
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {fieldErrors.password?.[0] && (
            <p id="register-password-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.password[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Confirm password
          </label>
          <input
            id="register-confirm-password"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword)
                setFieldErrors((p) => ({ ...p, confirmPassword: [] }));
            }}
            aria-invalid={Boolean(fieldErrors.confirmPassword?.length)}
            aria-describedby={
              fieldErrors.confirmPassword?.length ? 'register-confirm-error' : undefined
            }
            placeholder="Re-enter your password"
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
          {fieldErrors.confirmPassword?.[0] && (
            <p id="register-confirm-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.confirmPassword[0]}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating account…
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Create account
            </>
          )}
        </Button>

        <p className="text-center text-[11px] text-[var(--text-muted)]">
          Guest/local revision data is never merged automatically into a new account.
        </p>
      </form>
    </AuthLayout>
  );
}

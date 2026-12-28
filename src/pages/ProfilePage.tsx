import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  Save,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';
import { formatShortDate } from '@/utils/date';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [university, setUniversity] = useState(user?.university ?? '');
  const [course, setCourse] = useState(user?.course ?? '');
  const [semester, setSemester] = useState(user?.semester ?? '');
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (user) {
      setName(user.name);
      setUniversity(user.university ?? '');
      setCourse(user.course ?? '');
      setSemester(user.semester ?? '');
    }
  }, [user]);

  if (!user) return null;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSavedMessage(null);
    setFieldErrors({});

    if (name.trim().length < 2) {
      setFieldErrors({ name: ['Name must be at least 2 characters long.'] });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        university: university.trim(),
        course: course.trim(),
        semester: semester.trim(),
      });
      setSavedMessage('Profile saved to database.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not save profile changes. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-main)]">Profile</h1>
            <Badge tone="success">
              <Database className="h-3 w-3" aria-hidden="true" />
              Database-backed
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Your account and academic profile are stored securely in MongoDB via HttpOnly cookie
            sessions.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleLogout} disabled={loggingOut}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {loggingOut ? 'Signing out…' : 'Log out'}
        </Button>
      </div>

      {/* Overview card */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#6C5CE7] text-xl font-bold text-white shadow-sm">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-[var(--text-main)]">{user.name}</h2>
            <p className="truncate text-sm text-[var(--text-muted)]">{user.email}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Member since {formatShortDate(user.createdAt)}
            </p>
          </div>
        </div>
      </Card>

      {/* Edit form */}
      <Card className="p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[var(--text-main)]">Academic details</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Update your display name, university, course, and semester details.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {savedMessage && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{savedMessage}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
            >
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: [] }));
                if (savedMessage) setSavedMessage(null);
              }}
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
            {fieldErrors.name?.[0] && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="profile-university"
              className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
            >
              University / College
            </label>
            <input
              id="profile-university"
              type="text"
              maxLength={120}
              value={university}
              onChange={(e) => {
                setUniversity(e.target.value);
                if (savedMessage) setSavedMessage(null);
              }}
              placeholder="e.g. National Institute of Technology"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
            {fieldErrors.university?.[0] && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.university[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-course"
              className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
            >
              Course / Major
            </label>
            <input
              id="profile-course"
              type="text"
              maxLength={120}
              value={course}
              onChange={(e) => {
                setCourse(e.target.value);
                if (savedMessage) setSavedMessage(null);
              }}
              placeholder="e.g. B.Tech Computer Science"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          <div>
            <label
              htmlFor="profile-semester"
              className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
            >
              Semester
            </label>
            <input
              id="profile-semester"
              type="text"
              maxLength={40}
              value={semester}
              onChange={(e) => {
                setSemester(e.target.value);
                if (savedMessage) setSavedMessage(null);
              }}
              placeholder="e.g. Semester 5"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          <div className="pt-1 sm:col-span-2">
            <Button type="submit" size="md" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save changes
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Database, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { getOnboardingStorageKey } from '@/components/dashboard/OnboardingCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStudy } from '@/hooks/useStudy';
import { useToast } from '@/hooks/useToast';
import { getLegacyTopicsCount, hasLegacyStudySprintData, STORAGE_KEYS } from '@/services/storage';

export function SettingsPage() {
  const { status, user } = useAuth();
  const { showToast } = useToast();
  const {
    isAccountScoped,
    state,
    storageAvailable,
    setProfileName,
    clearSampleData,
    restoreSampleData,
    clearRevisionTopics,
  } = useStudy();
  const isAuthenticated = status === 'authenticated' && user !== null;
  const [nameInput, setNameInput] = useState(state.profileName);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleReopenOnboarding = () => {
    if (!user) return;
    try {
      window.localStorage.removeItem(getOnboardingStorageKey(user.id));
    } catch {
      // Ignore storage errors
    }
    showToast('Setup checklist will appear again on your dashboard.', 'success');
  };

  const legacyPresent = hasLegacyStudySprintData();
  const legacyCount = legacyPresent ? getLegacyTopicsCount() : 0;

  const handleSaveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileName(nameInput);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleClearTopics = () => {
    if (
      window.confirm(
        'Clear all revision topics from StudySprint? Original legacy studySprint.v1 data (if any) will NOT be deleted.',
      )
    ) {
      clearRevisionTopics();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-main)]">Settings</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Manage display name, starter topics, and local storage status.
        </p>
      </div>

      {/* Onboarding */}
      {isAuthenticated && (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-main)]">
                Workspace setup banner
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Restore the onboarding checklist on your dashboard if you previously dismissed it.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleReopenOnboarding} className="w-fit shrink-0">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reopen Onboarding
            </Button>
          </div>
        </Card>
      )}

      {/* Profile name */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text-main)]">Workspace greeting</h2>
          {isAuthenticated && (
            <Link to="/profile" className="text-xs font-medium text-[#6C5CE7] hover:underline">
              Edit database-backed profile
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          {isAuthenticated
            ? 'Signed-in greetings use your database-backed profile name. Local revision topics remain isolated to your account ID in this browser.'
            : 'Displayed in your Guest Mode dashboard greeting. Stored locally in this browser only.'}
        </p>
        {!isAccountScoped && (
          <form onSubmit={handleSaveName} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="max-w-xs flex-1">
              <label
                htmlFor="profile-name-input"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
              >
                Guest display name
              </label>
              <input
                id="profile-name-input"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
              />
            </div>
            <Button type="submit" size="md" className="h-10 w-fit">
              {savedFlag ? 'Saved' : 'Save name'}
            </Button>
          </form>
        )}
      </Card>

      {/* Sample Data & Migration */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              Local storage & legacy migration
            </h2>
          </div>
          <Badge tone={storageAvailable ? 'success' : 'warning'}>
            {storageAvailable ? 'localStorage active' : 'Storage unavailable'}
          </Badge>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/60 p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
            <div>
              <p className="font-medium text-[var(--text-main)]">
                Legacy key ({STORAGE_KEYS.legacyStudySprint}):{' '}
                {legacyPresent ? `Detected (${legacyCount} valid topic${legacyCount === 1 ? '' : 's'})` : 'Not found in this browser'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                StudySprint copies valid records from the legacy key into {STORAGE_KEYS.studyOS} on
                first launch and never deletes or overwrites your original legacy data.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-color)] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium text-[var(--text-main)]">Starter revision topics</p>
              <p className="text-xs text-[var(--text-muted)]">
                Optional sample topics shown inside the local quick Revision Tracker only.
              </p>
            </div>
            {state.sampleDataEnabled ? (
              <Button variant="outline" size="sm" onClick={clearSampleData}>
                Clear sample topics
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={restoreSampleData}>
                Load sample topics
              </Button>
            )}
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/5 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium text-[var(--text-main)]">Clear StudySprint revision topics</p>
              <p className="text-xs text-[var(--text-muted)]">
                Removes {state.revisionTopics.length} revision topic
                {state.revisionTopics.length === 1 ? '' : 's'} from StudySprint only.
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={handleClearTopics}
              disabled={state.revisionTopics.length === 0}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear topics
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

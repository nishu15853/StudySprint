import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Globe, LogIn, LogOut, Settings, User } from 'lucide-react';
import { cn } from '@/utils/cn';

interface UserAvatarMenuProps {
  isAuthenticated: boolean;
  userName?: string;
  userEmail?: string;
  onLogout: () => void;
  onSignIn: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatarMenu({
  isAuthenticated,
  userName,
  userEmail,
  onLogout,
  onSignIn,
}: UserAvatarMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const firstName = userName ? userName.trim().split(/\s+/)[0] : 'Guest';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer sm:pr-2.5"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6C5CE7] text-[10px] font-bold text-white">
          {isAuthenticated && userName ? getInitials(userName) : 'G'}
        </span>
        <span className="hidden max-w-[96px] truncate sm:inline">{firstName}</span>
        <ChevronDown
          className={cn('hidden h-3 w-3 text-[var(--text-muted)] transition-transform sm:inline', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className="card-elevated absolute right-0 top-[calc(100%+8px)] z-50 w-56 overflow-hidden rounded-xl p-1.5"
        >
          {isAuthenticated && userName && (
            <div className="mb-1 border-b border-[var(--border-color)] px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-[var(--text-main)]">{userName}</p>
              {userEmail && (
                <p className="truncate text-[11px] text-[var(--text-muted)]">{userEmail}</p>
              )}
            </div>
          )}

          {isAuthenticated && (
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--surface-subtle)]"
            >
              <User className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              Profile
            </Link>
          )}
          <Link
            to="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--surface-subtle)]"
          >
            <Settings className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            Settings
          </Link>
          <Link
            to="/"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--surface-subtle)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            Landing Page
          </Link>

          <div className="my-1 border-t border-[var(--border-color)]" />

          {isAuthenticated ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSignIn();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#6C5CE7] hover:bg-[#6C5CE7]/10 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Sign in
            </button>
          )}
        </div>
      )}
    </div>
  );
}

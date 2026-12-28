import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Settings,
  Share2,
  Timer,
  User,
  Users,
  X,
} from 'lucide-react';
import { GlobalSearch } from '@/components/layout/GlobalSearch';
import { QuickAddMenu } from '@/components/layout/QuickAddMenu';
import { UserAvatarMenu } from '@/components/layout/UserAvatarMenu';
import { JoinRoomModal } from '@/components/rooms/JoinRoomModal';
import { RoomFormModal } from '@/components/rooms/RoomFormModal';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import { useStudy } from '@/hooks/useStudy';
import { roomService } from '@/services/roomService';
import { cn } from '@/utils/cn';

interface NavEntry {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  match?: (pathname: string, search: string) => boolean;
}

const SIDEBAR_SECTIONS: Array<{ heading: string; items: NavEntry[] }> = [
  {
    heading: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/calendar', label: 'Calendar', icon: Calendar },
    ],
  },
  {
    heading: 'Academics',
    items: [
      {
        to: '/subjects',
        label: 'Subjects',
        icon: BookOpen,
        match: (p) => p === '/subjects' || (p.startsWith('/subjects/') && p !== '/subjects/import'),
      },
      { to: '/subjects/import', label: 'Import Syllabus', icon: FileUp },
      { to: '/exams', label: 'Examinations', icon: CalendarClock },
      { to: '/notes', label: 'Notes', icon: FileText },
    ],
  },
  {
    heading: 'Productivity',
    items: [
      {
        to: '/tasks',
        label: 'Tasks',
        icon: CheckSquare,
        match: (p, s) => p === '/tasks' && !s.includes('view=assigned'),
      },
      { to: '/focus', label: 'Focus Timer', icon: Timer },
      { to: '/revision', label: 'Revision', icon: Layers },
    ],
  },
  {
    heading: 'Collaboration',
    items: [
      { to: '/rooms', label: 'Study Rooms', icon: Users },
      {
        to: '/tasks?view=assigned',
        label: 'Shared Tasks',
        icon: Share2,
        match: (p, s) => p === '/tasks' && s.includes('view=assigned'),
      },
    ],
  },
  {
    heading: 'Insights',
    items: [{ to: '/analytics', label: 'Analytics', icon: BarChart3 }],
  },
];

function getPageHeaderInfo(pathname: string, search: string): { title: string; parent?: { label: string; to: string } } {
  if (pathname === '/dashboard') return { title: 'Dashboard' };
  if (pathname === '/calendar') return { title: 'Calendar' };
  if (pathname === '/subjects/import') return { title: 'Import Syllabus', parent: { label: 'Subjects', to: '/subjects' } };
  if (pathname.startsWith('/subjects/')) return { title: 'Subject Details', parent: { label: 'Subjects', to: '/subjects' } };
  if (pathname === '/subjects') return { title: 'Subjects' };
  if (pathname.startsWith('/rooms/')) return { title: 'Study Room', parent: { label: 'Study Rooms', to: '/rooms' } };
  if (pathname === '/rooms') return { title: 'Study Rooms' };
  if (pathname === '/tasks') return { title: search.includes('view=assigned') ? 'Shared Tasks' : 'Tasks' };
  if (pathname === '/notes') return { title: 'Notes' };
  if (pathname === '/exams') return { title: 'Examinations' };
  if (pathname === '/focus') return { title: 'Focus Timer' };
  if (pathname === '/revision') return { title: 'Revision' };
  if (pathname === '/analytics') return { title: 'Analytics' };
  if (pathname === '/resources') return { title: 'Resources' };
  if (pathname === '/settings') return { title: 'Settings' };
  if (pathname === '/profile') return { title: 'Profile' };
  return { title: 'Workspace' };
}

export function WorkspaceLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [joinRoomOpen, setJoinRoomOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, status, isGuestMode, logout, exitGuestMode } = useAuth();
  const { storageNotice, dismissStorageNotice } = useStudy();

  const isAuthenticated = status === 'authenticated' && user !== null;
  const headerInfo = getPageHeaderInfo(location.pathname, location.search);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleSignIn = () => {
    exitGuestMode();
    navigate('/login');
  };

  const renderNavSections = (isCompact: boolean) => (
    <div className="space-y-4">
      {SIDEBAR_SECTIONS.map((section) => (
        <div key={section.heading}>
          {!isCompact && (
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]/85">
              {section.heading}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map(({ to, label, icon: Icon, match }) => {
              const customActive = match ? match(location.pathname, location.search) : undefined;
              return (
                <li key={to}>
                  <NavLink
                    to={to}
                    title={isCompact ? label : undefined}
                    aria-label={isCompact ? label : undefined}
                    className={({ isActive }) => {
                      const active = customActive ?? isActive;
                      return cn(
                        'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors',
                        isCompact && 'justify-center px-2',
                        active
                          ? 'bg-[#6C5CE7]/10 text-[#5B4BD6]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]',
                      );
                    }}
                  >
                    {({ isActive }) => {
                      const active = customActive ?? isActive;
                      return (
                        <>
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              active && 'text-[#6C5CE7]',
                            )}
                            aria-hidden="true"
                          />
                          {!isCompact && <span className="truncate">{label}</span>}
                        </>
                      );
                    }}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  const renderBottomNav = (isCompact: boolean) => (
    <div className="space-y-0.5 border-t border-[var(--border-color)] p-3">
      <NavLink
        to="/settings"
        title={isCompact ? 'Settings' : undefined}
        aria-label={isCompact ? 'Settings' : undefined}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors',
            isCompact && 'justify-center px-2',
            isActive
              ? 'bg-[#6C5CE7]/10 text-[#5B4BD6]'
              : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]',
          )
        }
      >
        <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!isCompact && <span>Settings</span>}
      </NavLink>

      {isAuthenticated && (
        <NavLink
          to="/profile"
          title={isCompact ? 'Profile' : undefined}
          aria-label={isCompact ? 'Profile' : undefined}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors',
              isCompact && 'justify-center px-2',
              isActive
                ? 'bg-[#6C5CE7]/10 text-[#5B4BD6]'
                : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]',
            )
          }
        >
          <User className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!isCompact && <span>Profile</span>}
        </NavLink>
      )}

      {isAuthenticated ? (
        <button
          type="button"
          onClick={handleLogout}
          title={isCompact ? 'Logout' : undefined}
          aria-label={isCompact ? 'Logout' : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer',
            isCompact && 'justify-center px-2',
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!isCompact && <span>Logout</span>}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleSignIn}
          title={isCompact ? 'Sign in' : undefined}
          aria-label={isCompact ? 'Sign in' : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#6C5CE7] transition-colors hover:bg-[#6C5CE7]/10 cursor-pointer',
            isCompact && 'justify-center px-2',
          )}
        >
          <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!isCompact && <span>Sign in</span>}
        </button>
      )}

      {!isAuthenticated && isGuestMode && !isCompact && (
        <div className="px-2 pt-1.5">
          <Badge tone="warning">Guest Mode · Local</Badge>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[var(--surface-bg)] text-[var(--text-main)]">
      {/* Desktop collapsible sidebar (~236px expanded, 72px collapsed) */}
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--surface-card)] transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[72px]' : 'w-[236px]',
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center px-4',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <Link to="/" aria-label="StudySprint Home" className="rounded-lg">
            <BrandLogo compact={collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-2">
          {renderNavSections(collapsed)}
        </nav>

        {collapsed && (
          <div className="px-3 pb-1">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex h-8 w-full items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {renderBottomNav(collapsed)}
      </aside>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation drawer"
        >
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex h-full w-[min(17.5rem,82dvw)] flex-col border-r border-[var(--border-color)] bg-[var(--surface-card)] shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-color)] px-4">
              <Link to="/" onClick={() => setMobileOpen(false)} aria-label="StudySprint Home">
                <BrandLogo />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile workspace navigation" className="flex-1 overflow-y-auto px-3 py-3">
              {renderNavSections(false)}
            </nav>
            {renderBottomNav(false)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--surface-card)]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] text-[var(--text-main)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-sm sm:text-base">
              {headerInfo.parent && (
                <>
                  <Link
                    to={headerInfo.parent.to}
                    className="hidden truncate font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] sm:inline"
                  >
                    {headerInfo.parent.label}
                  </Link>
                  <span className="hidden text-[var(--text-muted)] sm:inline" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <span className="truncate font-[var(--font-display)] font-semibold text-[var(--text-main)]">
                {headerInfo.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <GlobalSearch />
            <QuickAddMenu
              isAuthenticated={isAuthenticated}
              onCreateRoom={() => setCreateRoomOpen(true)}
              onJoinRoom={() => setJoinRoomOpen(true)}
            />
            <UserAvatarMenu
              isAuthenticated={isAuthenticated}
              userName={user?.name}
              userEmail={user?.email}
              onLogout={() => void handleLogout()}
              onSignIn={handleSignIn}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {storageNotice && (
            <div
              role="alert"
              className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{storageNotice}</p>
              </div>
              <button
                type="button"
                onClick={dismissStorageNotice}
                aria-label="Dismiss notice"
                className="rounded-lg p-1 hover:bg-amber-500/15 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {/* Global Quick-Add Study Room modals */}
      <RoomFormModal
        open={createRoomOpen}
        mode="create"
        onClose={() => setCreateRoomOpen(false)}
        onSubmit={async (payload) => {
          const created = await roomService.createRoom(payload);
          navigate(`/rooms/${created.id}`);
        }}
      />
      <JoinRoomModal
        open={joinRoomOpen}
        onClose={() => setJoinRoomOpen(false)}
        onJoin={async (inviteCode) => {
          const joined = await roomService.joinRoom(inviteCode);
          navigate(`/rooms/${joined.id}`);
        }}
      />
    </div>
  );
}

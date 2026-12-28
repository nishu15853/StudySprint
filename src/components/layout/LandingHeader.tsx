import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#community', label: 'Community' },
  { href: '#faq', label: 'FAQ' },
] as const;

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();

  const isAuthenticated = status === 'authenticated' && user !== null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-200',
        scrolled
          ? 'border-b border-[#E9E5F5] bg-[#FAF9FF]/90 backdrop-blur-md'
          : 'bg-transparent',
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-[1220px] items-center justify-between gap-4 px-5 sm:px-8">
        {/* Left: Brand */}
        <a
          href="#top"
          aria-label="StudySprint Home"
          className="shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-[#6C35EE]"
        >
          <BrandLogo />
        </a>

        {/* Center: Navigation links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[14px] font-medium text-[#171735] transition-colors hover:text-[#6C35EE]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="inline-flex h-10 items-center rounded-xl px-3 text-[14px] font-medium text-[#171735] transition-colors hover:text-[#6C35EE]"
              >
                {user.name.split(/\s+/)[0]}
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#6C35EE] px-4 text-[14px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(108,53,238,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#5422CE]"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#C8B9F2] bg-white/85 px-4 text-[14px] font-semibold text-[#171735] transition-all hover:-translate-y-0.5 hover:border-[#6C35EE] hover:text-[#6C35EE]"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#6C35EE] px-4 text-[14px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(108,53,238,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#5422CE]"
              >
                Get started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E9E5F5] bg-white text-[#171735] cursor-pointer"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-[#E9E5F5] bg-[#FAF9FF]/98 px-5 pb-5 pt-3 backdrop-blur-md md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#171735] hover:bg-[#F2ECFF] hover:text-[#6C35EE]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#E9E5F5] pt-4">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#6C35EE] text-sm font-semibold text-white"
                >
                  Open Workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E9E5F5] text-sm font-medium text-[#55566F] cursor-pointer"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#C8B9F2] bg-white text-sm font-semibold text-[#171735]"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#6C35EE] text-sm font-semibold text-white"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

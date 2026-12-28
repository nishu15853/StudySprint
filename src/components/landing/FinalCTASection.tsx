import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export function FinalCTASection() {
  const navigate = useNavigate();
  const { status, user } = useAuth();
  const isAuthenticated = status === 'authenticated' && user !== null;

  return (
    <section className="py-8 sm:py-12" aria-labelledby="final-cta-heading">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#8758F5] via-[#6C35EE] to-[#5422CE] px-6 py-11 text-center shadow-[0_20px_48px_-20px_rgba(84,34,206,0.55)] sm:px-12 sm:py-14">
          {/* Decorative SVG curved waves on left and right */}
          <svg
            aria-hidden="true"
            viewBox="0 0 280 220"
            fill="none"
            className="pointer-events-none absolute -left-8 top-0 h-full w-48 opacity-25 sm:w-64"
          >
            <path d="M-20 40C70 20 120 110 260 95" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M-20 75C80 55 130 140 265 120" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M-20 115C90 95 140 175 270 150" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M-20 155C95 135 150 205 275 180" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 280 220"
            fill="none"
            className="pointer-events-none absolute -right-8 top-0 h-full w-48 opacity-25 sm:w-64"
          >
            <path d="M300 40C210 20 160 110 20 95" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M300 75C200 55 150 140 15 120" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M300 115C190 95 140 175 10 150" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M300 155C185 135 130 205 5 180" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>

          <div className="relative">
            <h2
              id="final-cta-heading"
              className="font-[var(--font-display)] text-[26px] font-extrabold tracking-[-0.025em] text-white sm:text-[36px]"
            >
              Ready to organize your semester?
            </h2>

            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
              className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-7 text-[15px] font-semibold text-[#171735] shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get started free'}
              <ArrowRight className="h-4 w-4 text-[#6C35EE]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

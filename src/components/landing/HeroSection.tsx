import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export function HeroSection() {
  const navigate = useNavigate();
  const { status, user, enterGuestMode } = useAuth();
  const isAuthenticated = status === 'authenticated' && user !== null;

  const handleExploreDemo = () => {
    if (!isAuthenticated) {
      enterGuestMode();
    }
    navigate('/dashboard');
  };

  return (
    <section
      id="top"
      className="relative overflow-x-clip pb-12 pt-10 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-16"
    >
      {/* Subtle radial lavender aura behind hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-20 -z-10 h-[440px] bg-[radial-gradient(ellipse_65%_55%_at_50%_20%,rgba(139,92,246,0.16),transparent_72%)]"
      />

      {/* Decorative dotted grids on left and right sides */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-6 -z-10 hidden h-64 w-56 opacity-70 sm:block lg:left-6 lg:w-72"
        style={{
          backgroundImage: 'radial-gradient(rgba(108, 53, 238, 0.24) 1.5px, transparent 1.5px)',
          backgroundSize: '20px 20px',
          maskImage: 'radial-gradient(circle at 20% 45%, black 35%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(circle at 20% 45%, black 35%, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-6 -z-10 hidden h-64 w-56 opacity-70 sm:block lg:right-6 lg:w-72"
        style={{
          backgroundImage: 'radial-gradient(rgba(108, 53, 238, 0.24) 1.5px, transparent 1.5px)',
          backgroundSize: '20px 20px',
          maskImage: 'radial-gradient(circle at 80% 45%, black 35%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(circle at 80% 45%, black 35%, transparent 78%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mx-auto max-w-[920px] px-5 text-center sm:px-8"
      >
        <h1 className="font-[var(--font-display)] text-[36px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#171735] sm:text-[48px] lg:text-[60px]">
          <span className="block">Your syllabus. Your study plan.</span>
          <span className="mt-1 block bg-gradient-to-r from-[#6C35EE] via-[#7A42F5] to-[#5422CE] bg-clip-text text-transparent">
            One workspace.
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-[#55566F] sm:text-[18px]">
          Organize your syllabus, track your progress and study with friends.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6C35EE] px-7 text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(108,53,238,0.62)] transition-all hover:-translate-y-0.5 hover:bg-[#5422CE] sm:w-auto cursor-pointer"
          >
            {isAuthenticated ? 'Open Workspace' : 'Get started free'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleExploreDemo}
            className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-[#C8B9F2] bg-white/90 px-7 text-[15px] font-semibold text-[#171735] transition-all hover:-translate-y-0.5 hover:border-[#6C35EE] hover:text-[#6C35EE] sm:w-auto cursor-pointer"
          >
            Explore demo
          </button>
        </div>
      </motion.div>
    </section>
  );
}

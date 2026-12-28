import { Check, ChevronDown, Monitor } from 'lucide-react';

export function SyllabusIllustration() {
  return (
    <div
      className="group relative mx-auto flex w-full max-w-[500px] items-center justify-center py-4 sm:py-6"
      aria-hidden="true"
    >
      {/* Subtle purple glow */}
      <div className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.14),transparent_70%)]" />

      <div className="relative flex w-full items-center justify-center gap-2 sm:gap-4">
        {/* Element 1: PDF Document */}
        <div className="relative w-[138px] shrink-0 -rotate-[6deg] rounded-2xl border border-[#E9E5F5] bg-white p-3.5 shadow-[0_18px_36px_-18px_rgba(23,23,53,0.22)] transition-transform duration-300 group-hover:-rotate-[4deg] group-hover:-translate-y-0.5 sm:w-[162px] sm:p-4">
          <div className="inline-flex rounded-md bg-[#E14658] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs">
            PDF
          </div>
          <p className="mt-2.5 text-center font-[var(--font-display)] text-[13px] font-bold text-[#171735] sm:text-[14px]">
            Syllabus
          </p>
          <div className="mt-3 space-y-2">
            <div className="h-1.5 w-full rounded-full bg-[#ECEAEF]" />
            <div className="h-1.5 w-[88%] rounded-full bg-[#ECEAEF]" />
            <div className="h-1.5 w-[94%] rounded-full bg-[#ECEAEF]" />
            <div className="h-1.5 w-[72%] rounded-full bg-[#ECEAEF]" />
            <div className="h-1.5 w-[84%] rounded-full bg-[#ECEAEF]" />
            <div className="h-1.5 w-[60%] rounded-full bg-[#ECEAEF]" />
          </div>
        </div>

        {/* Element 2: Hand-drawn curved purple SVG arrow */}
        <svg
          width="52"
          height="32"
          viewBox="0 0 52 32"
          fill="none"
          className="w-8 shrink-0 text-[#6C35EE] transition-transform duration-300 group-hover:translate-x-0.5 sm:w-12"
        >
          <path
            d="M3 25C15 11 31 8 46 13"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M39 7L47 13.2L38.2 19.2"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Element 3: Extracted Checklist Card */}
        <div className="relative w-[178px] shrink-0 rotate-[3.5deg] rounded-2xl border border-[#E9E5F5] bg-white p-3.5 shadow-[0_20px_42px_-18px_rgba(23,23,53,0.22)] transition-transform duration-300 group-hover:rotate-[2deg] group-hover:-translate-y-0.5 sm:w-[228px] sm:p-4">
          {/* Decorative purple strokes upper-right */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            className="pointer-events-none absolute -right-4 -top-5 text-[#6C35EE]"
          >
            <path d="M5 12L9 3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M12 16L22 10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M14 23L25 22" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>

          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 sm:h-7 sm:w-7">
                <Monitor className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span className="truncate font-[var(--font-display)] text-[11px] font-bold text-[#171735] sm:text-[13px]">
                Operating Systems
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#55566F]" />
          </div>

          {/* Unit I strip */}
          <div className="mt-2.5 rounded-lg bg-[#F2ECFF] px-2.5 py-1.5 text-[10px] font-bold text-[#171735] sm:text-[11px]">
            Unit I
          </div>

          {/* Checklist items */}
          <ul className="mt-2.5 space-y-2 text-[11px] font-medium text-[#171735] sm:text-[12px]">
            <li className="flex items-center gap-2">
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#6C35EE] text-white">
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
              <span className="truncate">Processes</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-flex h-4 w-4 shrink-0 rounded border border-[#C7C2DC] bg-white" />
              <span className="truncate">Threads</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-flex h-4 w-4 shrink-0 rounded border border-[#C7C2DC] bg-white" />
              <span className="truncate">CPU scheduling</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

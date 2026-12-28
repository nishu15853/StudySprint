import { motion } from 'framer-motion';

function UploadSyllabusArt() {
  return (
    <svg width="78" height="72" viewBox="0 0 78 72" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="38" cy="39" r="27" fill="#F2ECFF" />
      <rect
        x="17"
        y="17"
        width="34"
        height="42"
        rx="7"
        transform="rotate(-5 17 17)"
        fill="url(#docGrad)"
      />
      <rect x="24" y="29" width="18" height="3" rx="1.5" transform="rotate(-5 24 29)" fill="#FFFFFF" fillOpacity="0.85" />
      <rect x="24.5" y="37" width="14" height="3" rx="1.5" transform="rotate(-5 24.5 37)" fill="#FFFFFF" fillOpacity="0.7" />
      <rect x="25" y="45" width="19" height="3" rx="1.5" transform="rotate(-5 25 45)" fill="#FFFFFF" fillOpacity="0.75" />
      <path d="M55 15L58 8" stroke="#6C35EE" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M60 20L67 16" stroke="#6C35EE" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M60 26L67 27" stroke="#6C35EE" strokeWidth="2.4" strokeLinecap="round" />
      <defs>
        <linearGradient id="docGrad" x1="17" y1="17" x2="51" y2="59" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A98BFF" />
          <stop offset="1" stopColor="#6C35EE" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function PlanWeekArt() {
  return (
    <svg width="78" height="72" viewBox="0 0 78 72" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="38" cy="39" r="27" fill="#F2ECFF" />
      <rect x="16" y="19" width="38" height="38" rx="9" fill="#FFFFFF" stroke="#DCD0FA" strokeWidth="2" />
      <path d="M16 28C16 23.0294 20.0294 19 25 19H45C49.9706 19 54 23.0294 54 28V31H16V28Z" fill="url(#calGrad)" />
      <rect x="24" y="14" width="4.5" height="10" rx="2.25" fill="#6C35EE" />
      <rect x="41.5" y="14" width="4.5" height="10" rx="2.25" fill="#6C35EE" />
      <rect x="23" y="38" width="6.5" height="6" rx="1.8" fill="#D5C6FA" />
      <rect x="32.5" y="38" width="6.5" height="6" rx="1.8" fill="#D5C6FA" />
      <rect x="42" y="38" width="6.5" height="6" rx="1.8" fill="#D5C6FA" />
      <rect x="23" y="47" width="6.5" height="6" rx="1.8" fill="#D5C6FA" />
      <rect x="32.5" y="47" width="6.5" height="6" rx="1.8" fill="#9D7CF7" />
      <rect x="42" y="47" width="6.5" height="6" rx="1.8" fill="#D5C6FA" />
      <path d="M56 14L58 8" stroke="#6C35EE" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M60 19L66 15" stroke="#6C35EE" strokeWidth="2.4" strokeLinecap="round" />
      <defs>
        <linearGradient id="calGrad" x1="16" y1="19" x2="54" y2="31" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9B79F8" />
          <stop offset="1" stopColor="#6C35EE" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function TrackProgressArt() {
  return (
    <svg width="78" height="72" viewBox="0 0 78 72" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="38" cy="39" r="27" fill="#F2ECFF" />
      <rect x="16" y="43" width="12" height="16" rx="4" fill="#9C7AF8" />
      <rect x="32" y="34" width="12" height="25" rx="4" fill="#8255F3" />
      <rect x="48" y="23" width="12" height="36" rx="4" fill="#6C35EE" />
      <path
        d="M17 31C28 29 39 23 50 13"
        stroke="#10B981"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M42 12L51.5 11.5L50.5 21"
        stroke="#10B981"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const STEPS = [
  { id: 'upload', title: 'Upload your syllabus.', Art: UploadSyllabusArt },
  { id: 'plan', title: 'Plan your week.', Art: PlanWeekArt },
  { id: 'track', title: 'Track progress.', Art: TrackProgressArt },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 py-10 sm:py-12"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        {/* Centered heading with flanking lavender lines */}
        <div className="flex items-center justify-center gap-5">
          <span className="h-px w-16 bg-[#DCD4F0] sm:w-28" aria-hidden="true" />
          <h2
            id="how-it-works-heading"
            className="text-center font-[var(--font-display)] text-[28px] font-extrabold tracking-[-0.025em] text-[#171735] sm:text-[34px]"
          >
            How it works
          </h2>
          <span className="h-px w-16 bg-[#DCD4F0] sm:w-28" aria-hidden="true" />
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {STEPS.map(({ id, title, Art }, idx) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: idx * 0.06, ease: 'easeOut' }}
              className="flex items-center gap-4 rounded-2xl border border-[#E9E5F5] bg-white px-5 py-4 shadow-[0_8px_24px_-16px_rgba(23,23,53,0.16)] transition-all hover:-translate-y-0.5 hover:border-[#CFC1F5]"
            >
              <Art />
              <p className="font-[var(--font-display)] text-[16px] font-bold leading-snug text-[#171735] sm:text-[17px]">
                {title}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

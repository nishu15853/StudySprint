import { ArrowRight, Github } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';

export function CommunitySection() {
  return (
    <section
      id="community"
      className="scroll-mt-20 py-8 sm:py-10"
      aria-labelledby="community-heading"
    >
      <div className="mx-auto max-w-[1060px] px-5 sm:px-8">
        <div className="flex flex-col items-center justify-between gap-4 border-y border-[#E9E5F5] py-5 text-center md:flex-row md:text-left">
          <div className="flex flex-col items-center gap-3 md:flex-row md:gap-5">
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#171735] text-white"
              aria-hidden="true"
            >
              <Github className="h-5 w-5" />
            </span>

            <span
              aria-hidden="true"
              className="hidden h-7 w-px bg-[#DFD9F0] md:block"
            />

            <div className="flex flex-col items-center gap-1 md:flex-row md:items-baseline md:gap-3.5">
              <h2
                id="community-heading"
                className="font-[var(--font-display)] text-[16px] font-bold text-[#171735]"
              >
                Built by students, for students.
              </h2>
              <p className="text-[14px] text-[#55566F]">
                An open-source project to make studying simpler and more collaborative.
              </p>
            </div>
          </div>

          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-[#6C35EE] transition-colors hover:text-[#5422CE]"
          >
            Contribute
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

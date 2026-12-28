import { ArrowUpRight } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { SITE_CONFIG } from '@/config/site';

const FOOTER_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#community', label: 'Community' },
  { href: '#faq', label: 'FAQ' },
] as const;

export function LandingFooter() {
  return (
    <footer className="border-t border-[#E9E5F5] bg-[#FAF9FF]">
      <div className="mx-auto flex max-w-[1220px] flex-col items-center justify-between gap-5 px-5 py-7 sm:px-8 md:flex-row">
        <a href="#top" aria-label="StudySprint Home" className="shrink-0">
          <BrandLogo />
        </a>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-6">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[13px] font-medium text-[#55566F] transition-colors hover:text-[#6C35EE]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-4 md:border-l md:border-[#E9E5F5] md:pl-6">
          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#171735] transition-colors hover:text-[#6C35EE]"
          >
            Open Source
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}

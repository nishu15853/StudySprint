import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

const FAQ_ITEMS = [
  {
    id: 'free',
    question: 'Is StudySprint free?',
    answer:
      'Yes. StudySprint is completely free and open source for students to use without paid subscriptions.',
  },
  {
    id: 'storage',
    question: 'Where is my data stored?',
    answer:
      'When you sign in, your subjects, tasks, notes, exams, focus sessions, and study rooms are saved in your account database. In demo mode, data stays locally in your browser.',
  },
  {
    id: 'no-account',
    question: 'Can I use StudySprint without creating an account?',
    answer:
      'Yes. Click Explore demo to try the workspace locally right away. Creating an account lets you sync across devices and join collaborative study rooms.',
  },
] as const;

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section id="faq" className="scroll-mt-20 py-10 sm:py-12" aria-labelledby="faq-heading">
      <div className="mx-auto max-w-[760px] px-5 sm:px-8">
        {/* Centered heading with flanking lavender lines */}
        <div className="flex items-center justify-center gap-4">
          <span className="h-px w-10 bg-[#DCD4F0] sm:w-20" aria-hidden="true" />
          <h2
            id="faq-heading"
            className="text-center font-[var(--font-display)] text-[26px] font-extrabold tracking-[-0.025em] text-[#171735] sm:text-[34px]"
          >
            Frequently asked questions
          </h2>
          <span className="h-px w-10 bg-[#DCD4F0] sm:w-20" aria-hidden="true" />
        </div>

        <div className="mt-7 space-y-2.5">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-btn-${item.id}`;

            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-[#E9E5F5] bg-white shadow-[0_6px_20px_-14px_rgba(23,23,53,0.16)] transition-colors hover:border-[#D4C7F5]"
              >
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-[15px] font-semibold text-[#171735] cursor-pointer"
                >
                  <span>{item.question}</span>
                  <span
                    className={cn(
                      'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2ECFF] text-[#6C35EE] transition-colors',
                    )}
                    aria-hidden="true"
                  >
                    {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </span>
                </button>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="border-t border-[#F0ECF8] px-5 py-3.5 text-[14px] leading-relaxed text-[#55566F]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

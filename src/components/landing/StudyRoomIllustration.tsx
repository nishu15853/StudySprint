import { Check, Clock, Users } from 'lucide-react';

const DEMO_TASKS = [
  {
    title: 'Cache memory',
    status: 'Done',
    checked: true,
    pillClass:
      'bg-emerald-500/12 text-emerald-700',
    icon: 'done' as const,
  },
  {
    title: 'Pipelining',
    status: 'In progress',
    checked: false,
    pillClass: 'bg-amber-500/15 text-amber-700',
    icon: 'progress' as const,
  },
  {
    title: 'Practice problems',
    status: 'To do',
    checked: false,
    pillClass: 'bg-[#F2ECFF] text-[#6C35EE]',
    icon: 'todo' as const,
  },
] as const;

export function StudyRoomIllustration() {
  return (
    <div className="group relative mx-auto w-full max-w-[490px] py-2" aria-hidden="true">
      {/* Decorative purple strokes outside bottom-left */}
      <svg
        width="26"
        height="34"
        viewBox="0 0 26 34"
        fill="none"
        className="pointer-events-none absolute -left-4 bottom-8 hidden text-[#6C35EE] sm:block"
      >
        <path d="M22 6L12 10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M21 17L7 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M22 27L11 29" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>

      <div className="rounded-2xl border border-[#E9E5F5] bg-white p-4 shadow-[0_20px_44px_-22px_rgba(23,23,53,0.22)] transition-transform duration-300 group-hover:-translate-y-0.5 sm:p-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F2ECFF] text-[#6C35EE]">
              <Users className="h-4 w-4" />
            </span>
            <p className="truncate font-[var(--font-display)] text-[13px] font-bold text-[#171735] sm:text-[14px]">
              Computer Architecture — Study Room
            </p>
          </div>

          {/* 3 overlapping pastel member avatars */}
          <div className="flex -space-x-1.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#E3D7FF] text-[10px] font-bold text-[#5422CE]">
              NI
            </span>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#FCDCE4] text-[10px] font-bold text-[#A23B5B]">
              AR
            </span>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#D4F5E8] text-[10px] font-bold text-[#0F7652]">
              SK
            </span>
          </div>
        </div>

        {/* Group progress bar */}
        <div className="mt-4 flex items-center gap-3">
          <span className="shrink-0 text-[12px] font-medium text-[#55566F]">
            Group progress
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ECE8F6]">
            <div className="h-full w-[72%] rounded-full bg-[#6C35EE]" />
          </div>
          <span className="shrink-0 text-[12px] font-bold tabular-nums text-[#171735]">
            72%
          </span>
        </div>

        {/* Task rows */}
        <ul className="mt-4 divide-y divide-[#F0ECF8]">
          {DEMO_TASKS.map((task) => (
            <li key={task.title} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {task.checked ? (
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#10B981] text-white">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                ) : (
                  <span className="inline-flex h-4 w-4 shrink-0 rounded border border-[#C7C2DC] bg-white" />
                )}
                <span className="truncate text-[13px] font-medium text-[#171735]">
                  {task.title}
                </span>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${task.pillClass}`}
              >
                {task.icon === 'done' && <Check className="h-3 w-3 stroke-[2.5]" />}
                {task.icon === 'progress' && <Clock className="h-3 w-3" />}
                {task.icon === 'todo' && <Check className="h-3 w-3 opacity-60" />}
                {task.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

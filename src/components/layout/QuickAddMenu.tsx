import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  FileText,
  FileUp,
  KeyRound,
  Plus,
  Users,
} from 'lucide-react';
import { cn } from '@/utils/cn';

interface QuickAddMenuProps {
  isAuthenticated: boolean;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
}

export function QuickAddMenu({ isAuthenticated, onCreateRoom, onJoinRoom }: QuickAddMenuProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const actions = [
    { label: 'Add Subject', icon: BookOpen, onSelect: () => navigate('/subjects?new=1') },
    { label: 'Import Syllabus', icon: FileUp, onSelect: () => navigate('/subjects/import') },
    { label: 'Create Task', icon: CheckSquare, onSelect: () => navigate('/tasks?new=1') },
    { label: 'Add Examination', icon: CalendarClock, onSelect: () => navigate('/exams?new=1') },
    { label: 'Create Note', icon: FileText, onSelect: () => navigate('/notes?new=1') },
    ...(isAuthenticated
      ? [
          { label: 'Create Study Room', icon: Users, onSelect: onCreateRoom },
          { label: 'Join Study Room', icon: KeyRound, onSelect: onJoinRoom },
        ]
      : []),
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#6C5CE7] px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#5B4BD6] cursor-pointer sm:px-3.5"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Quick Add</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Quick add actions"
          className="card-elevated absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-xl p-1.5"
        >
          {actions.map(({ label, icon: Icon, onSelect }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelect();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-[#6C5CE7]" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

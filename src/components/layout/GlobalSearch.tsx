import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckSquare, FileText, Search, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSubjects } from '@/hooks/useSubjects';
import { productivityService } from '@/services/productivityService';
import type { PersonalNote, PersonalTask } from '@/types/productivity';

interface SearchResultItem {
  id: string;
  label: string;
  meta: string;
  to: string;
  kind: 'subject' | 'task' | 'note';
}

export function GlobalSearch() {
  const navigate = useNavigate();
  const { status } = useAuth();
  const { subjects } = useSubjects();
  const isAuthenticated = status === 'authenticated';

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [loadedExtra, setLoadedExtra] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Lazily fetch tasks & notes only when the user actually focuses the search bar
  const handleFocus = () => {
    setOpen(true);
    if (isAuthenticated && !loadedExtra) {
      setLoadedExtra(true);
      void Promise.all([
        productivityService.listTasks().catch(() => [] as PersonalTask[]),
        productivityService.listNotes().catch(() => [] as PersonalNote[]),
      ]).then(([t, n]) => {
        setTasks(t);
        setNotes(n);
      });
    }
  };

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: SearchResultItem[] = [];
    for (const s of subjects) {
      if (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `subj_${s.id}`,
          label: s.name,
          meta: s.code ? `${s.code} · Subject` : 'Subject',
          to: `/subjects/${s.id}`,
          kind: 'subject',
        });
      }
    }

    for (const t of tasks) {
      if (t.title.toLowerCase().includes(q) || t.subjectName.toLowerCase().includes(q)) {
        matches.push({
          id: `task_${t.id}`,
          label: t.title,
          meta: t.subjectName ? `${t.subjectName} · Task` : 'Task',
          to: '/tasks',
          kind: 'task',
        });
      }
    }

    for (const n of notes) {
      if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        matches.push({
          id: `note_${n.id}`,
          label: n.title,
          meta: n.subjectName ? `${n.subjectName} · Note` : 'Note',
          to: '/notes',
          kind: 'note',
        });
      }
    }

    return matches.slice(0, 8);
  }, [query, subjects, tasks, notes]);

  const showDropdown = open && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative hidden w-full max-w-xs md:block lg:max-w-sm">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={handleFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search subjects, tasks, notes…"
          aria-label="Search workspace"
          className="h-9 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-9 pr-8 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]/80 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search results"
          className="card-elevated absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl p-1.5"
        >
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
              No matches found for “{query}”.
            </p>
          ) : (
            results.map((item) => {
              const Icon =
                item.kind === 'subject'
                  ? BookOpen
                  : item.kind === 'task'
                    ? CheckSquare
                    : FileText;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => {
                    setOpen(false);
                    setQuery('');
                    navigate(item.to);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#6C5CE7]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[var(--text-main)]">
                      {item.label}
                    </p>
                    <p className="truncate text-[10px] text-[var(--text-muted)]">{item.meta}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

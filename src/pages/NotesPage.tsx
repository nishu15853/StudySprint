import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Database,
  Grid2x2,
  List,
  Loader2,
  Lock,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useSubjects } from '@/hooks/useSubjects';
import { productivityService } from '@/services/productivityService';
import type { PersonalNote } from '@/types/productivity';
import { cn } from '@/utils/cn';
import { formatRelativeTime } from '@/utils/date';

export function NotesPage() {
  const { status } = useAuth();
  const { subjects } = useSubjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = status === 'authenticated';

  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalNote | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [pinned, setPinned] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const selectedUnit = selectedSubject?.units.find((u) => u.id === unitId);

  const loadNotes = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      setNotes(await productivityService.listNotes());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notes.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setTitle('');
      setContent('');
      setSubjectId('');
      setUnitId('');
      setTopicId('');
      setTagsInput('');
      setPinned(false);
      setDirty(false);
      setEditorOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Warn before unloading browser tab with unsaved changes
  useEffect(() => {
    if (!editorOpen || !dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [editorOpen, dirty]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      for (const tag of note.tags) set.add(tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      if (subjectFilter !== 'all' && note.subjectId !== subjectFilter) return false;
      if (tagFilter !== 'all' && !note.tags.includes(tagFilter)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q) ||
          note.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [notes, subjectFilter, tagFilter, search]);

  const closeEditor = () => {
    if (dirty && !window.confirm('Discard unsaved changes to this note?')) return;
    setEditorOpen(false);
    setDirty(false);
  };

  const openCreate = () => {
    if (editorOpen && dirty && !window.confirm('Discard unsaved changes?')) return;
    setEditing(null);
    setTitle('');
    setContent('');
    setSubjectId('');
    setUnitId('');
    setTopicId('');
    setTagsInput('');
    setPinned(false);
    setDirty(false);
    setEditorOpen(true);
  };

  const openEdit = (note: PersonalNote) => {
    if (editorOpen && dirty && !window.confirm('Discard unsaved changes?')) return;
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setSubjectId(note.subjectId ?? '');
    setUnitId(note.unitId ?? '');
    setTopicId(note.topicId ?? '');
    setTagsInput(note.tags.join(', '));
    setPinned(note.pinned);
    setDirty(false);
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Note title is required.');
      return;
    }
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content,
        subjectId: subjectId || null,
        unitId: unitId || null,
        topicId: topicId || null,
        tags,
        pinned,
      };
      if (editing) await productivityService.updateNote(editing.id, payload);
      else await productivityService.createNote(payload);
      setDirty(false);
      setEditorOpen(false);
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save note.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note: PersonalNote) => {
    setError(null);
    try {
      await productivityService.updateNote(note.id, { pinned: !note.pinned });
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update note pin status.');
    }
  };

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--text-main)]">Private Notes</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
          Sign in to write private lecture notes linked to your subjects and topics. Notes are never
          shared automatically with study rooms.
        </p>
        <Link to="/login" className="mt-5 inline-flex">
          <Button>Sign in</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-main)]">Notes</h1>
            <Badge tone="success">
              <Database className="h-3 w-3" aria-hidden="true" />
              MongoDB synced
            </Badge>
            <Badge tone="neutral">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Private
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Clean, safe plain-text notes linked to your subjects. Never shared with study rooms.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Note
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {editorOpen && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              {editing ? 'Edit Note' : 'Create Note'}
              {dirty && (
                <span className="ml-2 text-xs font-medium text-amber-600">
                  · Unsaved changes
                </span>
              )}
            </h2>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-main)] cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => {
                  setPinned(e.target.checked);
                  setDirty(true);
                }}
                className="accent-[#6C5CE7]"
              />
              Pin note
            </label>
          </div>

          <form onSubmit={handleSave} className="mt-4 space-y-3">
            <input
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              placeholder="Note title *"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm font-medium text-[var(--text-main)]"
            />
            <textarea
              rows={8}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setDirty(true);
              }}
              placeholder="Write your lecture notes, formulas, or revision summary here…"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] p-3.5 text-sm leading-relaxed text-[var(--text-main)] font-mono"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setUnitId('');
                  setTopicId('');
                  setDirty(true);
                }}
                aria-label="Note subject"
                className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)]"
              >
                <option value="">No subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={unitId}
                onChange={(e) => {
                  setUnitId(e.target.value);
                  setTopicId('');
                  setDirty(true);
                }}
                disabled={!selectedSubject}
                aria-label="Note unit"
                className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)] disabled:opacity-50"
              >
                <option value="">Optional unit</option>
                {selectedSubject?.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.number}: {u.title}
                  </option>
                ))}
              </select>
              <select
                value={topicId}
                onChange={(e) => {
                  setTopicId(e.target.value);
                  setDirty(true);
                }}
                disabled={!selectedUnit}
                aria-label="Note topic"
                className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)] disabled:opacity-50"
              >
                <option value="">Optional topic</option>
                {selectedUnit?.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={tagsInput}
              onChange={(e) => {
                setTagsInput(e.target.value);
                setDirty(true);
              }}
              placeholder="Tags (comma-separated, e.g. exam, formulas, important)"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)]"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={closeEditor}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Save Note
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search note titles, content, or tags…"
            className="h-9 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-9 pr-3 text-xs text-[var(--text-main)]"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filter notes by subject"
          className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
        >
          <option value="all">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {allTags.length > 0 && (
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            aria-label="Filter notes by tag"
            className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
          >
            <option value="all">All tags</option>
            {allTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
        )}
        <div className="inline-flex rounded-xl bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={layout === 'grid'}
            onClick={() => setLayout('grid')}
            className={cn(
              'rounded-lg p-1.5 cursor-pointer',
              layout === 'grid' ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)]',
            )}
          >
            <Grid2x2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={layout === 'list'}
            onClick={() => setLayout('list')}
            className={cn(
              'rounded-lg p-1.5 cursor-pointer',
              layout === 'list' ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)]',
            )}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
          Loading notes…
        </div>
      ) : filteredNotes.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
          No notes found. Click <strong>New Note</strong> to capture lecture summaries or exam formulas.
        </Card>
      ) : (
        <div
          className={cn(
            layout === 'grid'
              ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
              : 'space-y-3',
          )}
        >
          {filteredNotes.map((note) => (
            <Card key={note.id} className={cn('flex flex-col p-5', note.pinned && 'border-[#6C5CE7]/35')}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {note.pinned && <Badge tone="primary">Pinned</Badge>}
                    {note.subjectName && <Badge tone="neutral">{note.subjectName}</Badge>}
                  </div>
                  <h3 className="mt-2 truncate text-base font-semibold text-[var(--text-main)]">
                    {note.title}
                  </h3>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => void handleTogglePin(note)}
                    aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                    className={cn(
                      'inline-flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer',
                      note.pinned ? 'text-[#6C5CE7] bg-[#6C5CE7]/10' : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]',
                    )}
                  >
                    <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(note)}
                    aria-label={`Edit ${note.title}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete note "${note.title}"?`)) return;
                      setError(null);
                      try {
                        await productivityService.deleteNote(note.id);
                        await loadNotes();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Could not delete note.');
                      }
                    }}
                    aria-label={`Delete ${note.title}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-muted)]">
                {note.content || 'Empty note'}
              </p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[11px] text-[var(--text-muted)]">
                <div className="flex flex-wrap gap-1">
                  {note.tags.map((tag) => (
                    <span key={tag} className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5">
                      #{tag}
                    </span>
                  ))}
                </div>
                <span>Updated {formatRelativeTime(note.updatedAt)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

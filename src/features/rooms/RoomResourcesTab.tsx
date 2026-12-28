import { useState, type FormEvent } from 'react';
import { AlertCircle, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { roomService } from '@/services/roomService';
import {
  RESOURCE_CATEGORIES,
  type ResourceCategory,
  type SharedResource,
} from '@/types/room';
import { formatShortDate } from '@/utils/date';

interface RoomResourcesTabProps {
  roomId: string;
  currentUserId: string;
  isOwner: boolean;
  resources: SharedResource[];
  onRefresh: () => Promise<void>;
}

export function RoomResourcesTab({
  roomId,
  currentUserId,
  isOwner,
  resources,
  onRefresh,
}: RoomResourcesTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ResourceCategory>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('website');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = resources.filter((res) => {
    if (categoryFilter !== 'all' && res.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        res.title.toLowerCase().includes(q) ||
        res.subject.toLowerCase().includes(q) ||
        res.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleAdd = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !url.trim()) {
      setError('Title and URL are required.');
      return;
    }
    setSaving(true);
    try {
      await roomService.createResource(roomId, {
        title: title.trim(),
        url: url.trim(),
        category,
        subject: subject.trim(),
        description: description.trim(),
      });
      setTitle('');
      setUrl('');
      setSubject('');
      setDescription('');
      setShowAdd(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not share resource.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources…"
              className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-8 pr-3 text-xs text-[var(--text-main)]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
            aria-label="Filter by category"
            className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
          >
            <option value="all">All categories</option>
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <Button size="sm" onClick={() => setShowAdd((v) => !v)}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Share Resource
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Resource title *"
              className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
            />
            <input
              required
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/notes"
              className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ResourceCategory)}
              className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
            >
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (optional)"
              className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] sm:col-span-2"
            />
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? 'Sharing…' : 'Add Resource'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
          No shared resources yet. Only safe http:// and https:// links are allowed.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((res) => {
            const canDelete = isOwner || res.addedBy.id === currentUserId;
            const catLabel =
              RESOURCE_CATEGORIES.find((c) => c.value === res.category)?.label ?? res.category;
            return (
              <Card key={res.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="primary">{catLabel}</Badge>
                      {res.subject && <Badge tone="neutral">{res.subject}</Badge>}
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-[var(--text-main)]">
                      {res.title}
                    </h4>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label={`Delete resource ${res.title}`}
                      onClick={async () => {
                        if (!window.confirm(`Delete resource "${res.title}"?`)) return;
                        await roomService.deleteResource(roomId, res.id);
                        await onRefresh();
                      }}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {res.description && (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{res.description}</p>
                )}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                  <span>
                    Added by {res.addedBy.name} · {formatShortDate(res.createdAt)}
                  </span>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#6C5CE7] hover:underline"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { RoadmapPlaceholder } from '@/components/shared/RoadmapPlaceholder';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function ResourcesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-main)]">Personal Resources</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Cross-subject personal bookmarking library (upcoming SWOC contribution).
        </p>
      </div>

      <Card className="flex flex-col justify-between gap-3 border-[#6C5CE7]/25 bg-[#6C5CE7]/6 p-5 sm:flex-row sm:items-center">
        <div className="text-sm">
          <p className="font-semibold text-[var(--text-main)]">
            Shared Resource Library is already live inside Study Rooms
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Add YouTube playlists, PDF links, documentation, notes, and previous-year questions
            with category filters inside any room’s Resources tab.
          </p>
        </div>
        <Link to="/rooms">
          <Button size="sm">Open Study Rooms</Button>
        </Link>
      </Card>

      <RoadmapPlaceholder
        title="Personal Cross-Subject Resource Library"
        phase="Future SWOC"
        description="Save personal lecture slides, documentation links, previous year papers, and video playlists organized under your subjects."
        plannedItems={[
          'Save categorized links per personal subject',
          'Quick search and filter by resource type',
          'Pin key exam references',
          'Optional copy into a Study Room resource library',
        ]}
      />
    </div>
  );
}

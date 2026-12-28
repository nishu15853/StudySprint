import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  FileText,
  FolderArchive,
  ListChecks,
  Timer,
  type LucideProps,
} from 'lucide-react';
import { FeatureCardItem } from '@/types/studyos';

const ICON_MAP: Record<FeatureCardItem['iconName'], React.ComponentType<LucideProps>> = {
  BookOpen,
  ListChecks,
  CheckSquare,
  FileText,
  CalendarClock,
  Timer,
  BarChart3,
  FolderArchive,
};

export function FeatureIcon({
  name,
  className,
}: {
  name: FeatureCardItem['iconName'];
  className?: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}

import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Cpu, FileUp, Layers, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { AcademicSubject } from '@/types/subject';

interface ContinueLearningSectionProps {
  subjects: AcademicSubject[];
}

const ICONS = [Cpu, Monitor, Layers, BookOpen];

function getNextIncompleteTopic(subject: AcademicSubject): string | null {
  for (const unit of subject.units) {
    for (const topic of unit.topics) {
      if (topic.status !== 'completed') {
        return topic.title;
      }
    }
  }
  return null;
}

export function ContinueLearningSection({ subjects }: ContinueLearningSectionProps) {
  // Prioritize most recently updated subjects (reliable updatedAt timestamp, no fabricated data)
  const visible = [...subjects]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);

  return (
    <section aria-labelledby="continue-learning-heading" className="space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="continue-learning-heading"
          className="text-[19px] font-semibold text-[var(--text-main)]"
        >
          Continue Learning
        </h2>
        <Link
          to="/subjects"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C5CE7] hover:underline"
        >
          View all subjects
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {visible.length === 0 ? (
        <Card className="flex flex-col items-center justify-center rounded-[20px] px-6 py-10 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-[var(--text-main)]">No subjects yet</p>
          <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
            Import your syllabus PDF or create a subject to track units, topics, and completion here.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to="/subjects/import">
              <Button size="sm">
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                Import Syllabus
              </Button>
            </Link>
            <Link to="/subjects?new=1">
              <Button variant="outline" size="sm">
                Add Subject
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((subject, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            const nextTopic = getNextIncompleteTopic(subject);

            return (
              <Link
                key={subject.id}
                to={`/subjects/${subject.id}`}
                className="group block rounded-[20px]"
              >
                <Card className="flex h-full flex-col justify-between rounded-[20px] p-5 transition-all group-hover:-translate-y-0.5 group-hover:border-[#6C5CE7]/40">
                  <div>
                    <div className="flex items-start gap-3.5">
                      <span
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                        style={{
                          backgroundColor: `${subject.color}1A`,
                          color: subject.color,
                        }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--text-main)] group-hover:text-[#6C5CE7]">
                          {subject.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {[
                            subject.code,
                            `${subject.units.length} unit${subject.units.length === 1 ? '' : 's'}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    {nextTopic && (
                      <p className="mt-3 truncate text-xs text-[var(--text-muted)]">
                        Next: <span className="font-medium text-[var(--text-main)]">{nextTopic}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${subject.progressPercent}%`,
                          backgroundColor: subject.color,
                        }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="tabular-nums text-[var(--text-muted)]">
                        {subject.completedTopics}/{subject.totalTopics} topics
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-[var(--text-main)]">
                        {subject.progressPercent}%
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          style={{ color: subject.color }}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

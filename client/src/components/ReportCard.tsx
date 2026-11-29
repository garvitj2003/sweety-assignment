import type { ReportSeriesItem, ReportSummary } from '../types';
import { formatReadableDate } from './ReadingsTable';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  getGlucoseTone,
  StatTile,
} from './ui';

export interface ReportCardProps {
  title: string;
  report: ReportSummary;
  readings?: ReportSeriesItem[];
}

function formatRangeLabel(start: string, end: string): string {
  if (start === end) return formatReadableDate(start);
  return `${formatReadableDate(start)} – ${formatReadableDate(end)}`;
}

export function ReportCard({ title, report, readings }: ReportCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="tabular-nums">
            {formatRangeLabel(report.range.start, report.range.end)}
          </CardDescription>
        </div>
        <Badge tone={report.count > 0 ? 'emerald' : 'neutral'}>
          {report.count} {report.count === 1 ? 'reading' : 'readings'}
        </Badge>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {report.count === 0 ? (
          <EmptyState
            title="No readings in this period"
            description="Once readings are logged for these dates, your summary metrics will appear here."
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Average" value={report.average} unit="mg/dl" />
              <StatTile label="Readings" value={report.count} />
              <StatTile label="Highest" value={report.highest} unit="mg/dl" />
              <StatTile label="Lowest" value={report.lowest} unit="mg/dl" />
            </div>

            {readings && readings.length > 0 && (
              <div className="space-y-2 border-t border-zinc-100 pt-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Readings by slot
                </p>
                <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-100 bg-zinc-50/40">
                  {readings.map((item) => {
                    const tone = getGlucoseTone(item.value);
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-zinc-700">{item.slot}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-950 tabular-nums">
                            {item.value} mg/dl
                          </span>
                          <Badge tone={tone.tone}>{tone.label}</Badge>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

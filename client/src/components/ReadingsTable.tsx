import type { PaginationMeta, Reading } from '../types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  getGlucoseTone,
} from './ui';

export interface ReadingsTableProps {
  readings: Reading[];
  pagination: PaginationMeta;
  loading?: boolean;
  onEdit: (reading: Reading) => void;
  onDelete: (reading: Reading) => void;
  onPageChange: (page: number) => void;
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function ReadingsTable({
  readings,
  pagination,
  loading = false,
  onEdit,
  onDelete,
  onPageChange,
}: ReadingsTableProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Reading log</CardTitle>
          <CardDescription>
            {pagination.total} {pagination.total === 1 ? 'entry' : 'entries'} recorded
          </CardDescription>
        </div>
        <Badge tone="neutral">
          Page {pagination.page} of {pagination.totalPages}
        </Badge>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-2 p-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-zinc-100" />
            ))}
          </div>
        ) : readings.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No readings logged yet"
              description="Add your first blood glucose reading to start tracking your daily and monthly trends."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-100 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Time slot</th>
                  <th className="px-5 py-3">Glucose</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {readings.map((r) => {
                  const status = getGlucoseTone(r.value);
                  return (
                    <tr
                      key={r.id}
                      className="transition-colors duration-100 hover:bg-zinc-50/80"
                    >
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-zinc-900 tabular-nums">
                        {formatReadableDate(r.date)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-zinc-600">{r.slot}</td>
                      <td className="whitespace-nowrap px-5 py-3 font-semibold text-zinc-950 tabular-nums">
                        {r.value}{' '}
                        <span className="text-xs font-normal text-zinc-400">mg/dl</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onEdit(r)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => onDelete(r)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-3">
            <span className="text-xs text-zinc-500 tabular-nums">
              Showing page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

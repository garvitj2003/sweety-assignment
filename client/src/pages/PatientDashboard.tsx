import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { GlucoseChart } from '../components/GlucoseChart';
import { getTodayLocalDate, ReadingForm, type ReadingFormValues } from '../components/ReadingForm';
import { ReadingsTable } from '../components/ReadingsTable';
import { ReportCard } from '../components/ReportCard';
import { Alert, Button, Input, Modal } from '../components/ui';
import type { PaginationMeta, Reading, ReportsResponse } from '../types';

export function PatientDashboard() {
  const [selectedDate, setSelectedDate] = useState(getTodayLocalDate);
  const [page, setPage] = useState(1);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [reports, setReports] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReading, setEditingReading] = useState<Reading | null>(null);
  const [deletingReading, setDeletingReading] = useState<Reading | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [readingsRes, reportsRes] = await Promise.all([
        api.getReadings(page, 20),
        api.getReports(selectedDate),
      ]);
      setReadings(readingsRes.readings);
      setPagination(readingsRes.pagination);
      setReports(reportsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [page, selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleSaveReading(values: ReadingFormValues) {
    if (editingReading) {
      await api.updateReading(editingReading.id, values);
      setNotice('Reading updated.');
    } else {
      await api.createReading(values);
      setNotice('Reading added.');
    }
    setIsFormOpen(false);
    setEditingReading(null);
    await fetchData();
  }

  async function handleConfirmDelete() {
    if (!deletingReading) return;
    setDeleting(true);
    try {
      await api.deleteReading(deletingReading.id);
      setDeletingReading(null);
      setNotice('Reading deleted.');
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete reading.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Glucose overview
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Log up to 4 readings per day and review daily, month-to-date, and monthly summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
            <Input
              label="Report date"
              type="date"
              max={getTodayLocalDate()}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
            />
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditingReading(null);
              setIsFormOpen(true);
            }}
          >
            + Add reading
          </Button>
        </div>
      </div>

      {error && (
        <Alert tone="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert tone="success" onDismiss={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      {reports && (
        <>
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <ReportCard
              title="Daily report"
              report={reports.daily}
              readings={reports.daily.readings}
            />
            <ReportCard title="Month-to-date" report={reports.monthToDate} />
            <ReportCard title="Previous month" report={reports.monthly} />
          </section>

          <GlucoseChart
            mtdSeries={reports.monthToDate.series}
            monthlySeries={reports.monthly.series}
          />
        </>
      )}

      <ReadingsTable
        readings={readings}
        pagination={pagination}
        loading={loading}
        onEdit={(reading) => {
          setEditingReading(reading);
          setIsFormOpen(true);
        }}
        onDelete={(reading) => setDeletingReading(reading)}
        onPageChange={(nextPage) => setPage(nextPage)}
      />

      <Modal
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingReading(null);
        }}
        title={editingReading ? 'Edit reading' : 'Add glucose reading'}
        description="Record your blood glucose value in mg/dl (40–600)."
      >
        <ReadingForm
          initialReading={editingReading}
          existingReadings={readings}
          defaultDate={selectedDate}
          onSubmit={handleSaveReading}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingReading(null);
          }}
        />
      </Modal>

      <Modal
        open={Boolean(deletingReading)}
        onClose={() => setDeletingReading(null)}
        title="Delete reading?"
        description={
          deletingReading
            ? `This will permanently remove the ${deletingReading.slot} reading (${deletingReading.value} mg/dl) on ${deletingReading.date}.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setDeletingReading(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
            Delete reading
          </Button>
        </div>
      </Modal>
    </main>
  );
}

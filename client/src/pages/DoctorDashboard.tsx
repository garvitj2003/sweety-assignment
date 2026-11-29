import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { GlucoseChart } from '../components/GlucoseChart';
import { getTodayLocalDate } from '../components/ReadingForm';
import { ReportCard } from '../components/ReportCard';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
} from '../components/ui';
import type { PatientSummary, ReportsResponse } from '../types';

export function DoctorDashboard() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(getTodayLocalDate);
  const [reports, setReports] = useState<ReportsResponse | null>(null);
  const [assignEmail, setAssignEmail] = useState('');
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchPatients = useCallback(async () => {
    setLoadingPatients(true);
    try {
      const res = await api.getDoctorPatients();
      setPatients(res.patients);
      if (res.patients.length > 0 && selectedPatientId === null) {
        setSelectedPatientId(res.patients[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assigned patients.');
    } finally {
      setLoadingPatients(false);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    if (!selectedPatientId) {
      setReports(null);
      return;
    }
    setLoadingReports(true);
    api
      .getPatientReports(selectedPatientId, selectedDate)
      .then((res) => setReports(res))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load patient reports.')
      )
      .finally(() => setLoadingReports(false));
  }, [selectedPatientId, selectedDate]);

  async function handleAssign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await api.assignPatient(assignEmail);
      setAssignEmail('');
      setNotice(`Assigned ${res.patient.name}.`);
      setPatients((prev) => [res.patient, ...prev]);
      setSelectedPatientId(res.patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign patient.');
    }
  }

  async function handleUnassign(patientId: number) {
    setError(null);
    try {
      await api.unassignPatient(patientId);
      const next = patients.filter((p) => p.id !== patientId);
      setPatients(next);
      if (selectedPatientId === patientId) {
        setSelectedPatientId(next[0]?.id ?? null);
      }
      setNotice('Patient removed from your roster.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove patient.');
    }
  }

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Doctor portal
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Review blood glucose reports and monthly trends for your assigned patients.
          </p>
        </div>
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

      {/* Top patient roster + assign bar so reports get full width */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Assigned patients</CardTitle>
              <CardDescription>Select a patient to view their reports</CardDescription>
            </div>
            <Badge tone="neutral">{patients.length} active</Badge>
          </CardHeader>
          <CardContent className="p-3">
            {loadingPatients ? (
              <div className="h-12 animate-pulse rounded-xl bg-zinc-100" />
            ) : patients.length === 0 ? (
              <EmptyState
                title="No assigned patients"
                description="Assign a patient using their email on the right to view their reports."
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                {patients.map((p) => {
                  const active = p.id === selectedPatientId;
                  return (
                    <div
                      key={p.id}
                      className={[
                        'inline-flex items-center gap-2 rounded-xl border px-3 py-2 transition-[background-color,border-color,color] duration-150',
                        active
                          ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs'
                          : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-300 hover:bg-zinc-50',
                      ].join(' ')}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPatientId(p.id)}
                        className="text-left cursor-pointer"
                      >
                        <p className="text-xs font-semibold leading-tight">{p.name}</p>
                        <p
                          className={[
                            'text-[11px] leading-tight',
                            active ? 'text-zinc-300' : 'text-zinc-500',
                          ].join(' ')}
                        >
                          {p.email}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUnassign(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className={[
                          'rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors duration-150 cursor-pointer',
                          active
                            ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                            : 'text-zinc-400 hover:bg-rose-50 hover:text-rose-600',
                        ].join(' ')}
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Assign patient</CardTitle>
              <CardDescription>Add a patient by their registered email</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAssign} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Patient email"
                  type="email"
                  placeholder="demo@sweety.app"
                  value={assignEmail}
                  onChange={(e) => setAssignEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" variant="primary" className="h-10 shrink-0">
                Assign
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      {selectedPatient && (
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>Showing reports for</span>
          <Badge tone="sky">
            {selectedPatient.name} · {selectedPatient.email}
          </Badge>
        </div>
      )}

      {loadingReports ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-zinc-200/70" />
          ))}
        </div>
      ) : reports ? (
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
      ) : (
        <EmptyState
          title="Select a patient"
          description="Choose an assigned patient above to inspect their daily and monthly glucose reports."
        />
      )}
    </main>
  );
}

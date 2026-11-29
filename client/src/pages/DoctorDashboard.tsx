import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { GlucoseChart } from '../components/GlucoseChart';
import { getTodayLocalDate } from '../components/ReadingForm';
import { ReportCard } from '../components/ReportCard';
import {
  Alert,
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Assign patient</CardTitle>
                <CardDescription>Add a patient by their registered email</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAssign} className="space-y-3">
                <Input
                  label="Patient email"
                  type="email"
                  placeholder="demo@sweety.app"
                  value={assignEmail}
                  onChange={(e) => setAssignEmail(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary" className="w-full">
                  Assign patient
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Assigned patients</CardTitle>
                <CardDescription>{patients.length} active</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-2">
              {loadingPatients ? (
                <div className="space-y-2 p-2">
                  <div className="h-12 animate-pulse rounded-xl bg-zinc-100" />
                </div>
              ) : patients.length === 0 ? (
                <div className="p-3">
                  <EmptyState
                    title="No assigned patients"
                    description="Assign a patient using their email above to view their reports."
                  />
                </div>
              ) : (
                <ul className="space-y-1">
                  {patients.map((p) => {
                    const active = p.id === selectedPatientId;
                    return (
                      <li
                        key={p.id}
                        className={[
                          'flex items-center justify-between rounded-xl px-3 py-2.5 transition-colors duration-150',
                          active ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-100/80',
                        ].join(' ')}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedPatientId(p.id)}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <p className="text-xs font-semibold">{p.name}</p>
                          <p
                            className={[
                              'text-[11px]',
                              active ? 'text-zinc-300' : 'text-zinc-500',
                            ].join(' ')}
                          >
                            {p.email}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnassign(p.id)}
                          className={[
                            'ml-2 rounded px-2 py-1 text-[11px] font-medium cursor-pointer',
                            active
                              ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                              : 'text-zinc-400 hover:bg-rose-50 hover:text-rose-600',
                          ].join(' ')}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-8">
          {loadingReports ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-2xl bg-zinc-200/70" />
              ))}
            </div>
          ) : reports ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <ReportCard
                  title="Daily report"
                  report={reports.daily}
                  readings={reports.daily.readings}
                />
                <ReportCard title="Month-to-date" report={reports.monthToDate} />
                <ReportCard title="Previous month" report={reports.monthly} />
              </div>
              <GlucoseChart
                mtdSeries={reports.monthToDate.series}
                monthlySeries={reports.monthly.series}
              />
            </>
          ) : (
            <EmptyState
              title="Select a patient"
              description="Choose an assigned patient on the left to inspect their daily and monthly glucose reports."
            />
          )}
        </div>
      </div>
    </main>
  );
}

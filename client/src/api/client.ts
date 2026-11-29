import type {
  PatientSummary,
  Reading,
  ReadingSlot,
  ReadingsResponse,
  ReportsResponse,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('sweety_token');
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) headers.set('X-Timezone', tz);
  } catch {
    // Ignore if Intl timezone is unavailable
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || 'Something went wrong.', res.status);
  }
  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me() {
    return request<{ user: User }>('/auth/me');
  },

  getReadings(page = 1, limit = 20) {
    return request<ReadingsResponse>(`/readings?page=${page}&limit=${limit}`);
  },

  createReading(payload: { date: string; slot: ReadingSlot; value: number }) {
    return request<{ reading: Reading }>('/readings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateReading(id: number, payload: { date: string; slot: ReadingSlot; value: number }) {
    return request<{ reading: Reading }>(`/readings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteReading(id: number) {
    return request<{ message: string }>(`/readings/${id}`, {
      method: 'DELETE',
    });
  },

  getReports(date: string) {
    return request<ReportsResponse>(`/reports?date=${encodeURIComponent(date)}`);
  },

  getDoctorPatients() {
    return request<{ patients: PatientSummary[] }>('/doctor/patients');
  },

  assignPatient(email: string) {
    return request<{ patient: PatientSummary }>('/doctor/patients', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  unassignPatient(patientId: number) {
    return request<{ message: string }>(`/doctor/patients/${patientId}`, {
      method: 'DELETE',
    });
  },

  getPatientReports(patientId: number, date: string) {
    return request<ReportsResponse>(
      `/doctor/patients/${patientId}/reports?date=${encodeURIComponent(date)}`
    );
  },

  runReminderJob() {
    return request<{ queued: boolean; result?: { remindersSent: number } }>(
      '/jobs/reminders/run',
      { method: 'POST' }
    );
  },
};

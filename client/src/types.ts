export const READING_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
] as const;

export type ReadingSlot = (typeof READING_SLOTS)[number];

export type UserRole = 'patient' | 'doctor';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Reading {
  id: number;
  userId: number;
  date: string; // YYYY-MM-DD
  slot: ReadingSlot;
  value: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReadingsResponse {
  readings: Reading[];
  pagination: PaginationMeta;
}

export interface ReportDateRange {
  start: string;
  end: string;
}

export interface ReportSummary {
  range: ReportDateRange;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

export interface ReportSeriesItem {
  id: number;
  date: string;
  slot: ReadingSlot;
  value: number;
}

export interface DailyReport extends ReportSummary {
  readings: ReportSeriesItem[];
}

export interface PeriodReport extends ReportSummary {
  series: ReportSeriesItem[];
}

export interface ReportsResponse {
  selectedDate: string;
  daily: DailyReport;
  monthToDate: PeriodReport;
  monthly: PeriodReport;
  cached?: boolean;
  patient?: Pick<User, 'id' | 'name' | 'email'>;
}

export interface PatientSummary {
  id: number;
  name: string;
  email: string;
  assignedAt: string;
}

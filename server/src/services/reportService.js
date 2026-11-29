import prisma from '../db/prisma.js';
import { getCachedReport, setCachedReport } from './cache.js';
import {
  formatDateOnly,
  getTodayDateString,
  isValidDateString,
  SLOT_ORDER,
  toUtcDate,
} from './readingValidation.js';

export function computeDateRanges(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const mm = String(month).padStart(2, '0');
  const mtdStart = `${year}-${mm}-01`;

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevMm = String(prevMonth).padStart(2, '0');
  const lastDayOfPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const prevStart = `${prevYear}-${prevMm}-01`;
  const prevEnd = `${prevYear}-${prevMm}-${String(lastDayOfPrevMonth).padStart(2, '0')}`;

  return {
    daily: { start: dateStr, end: dateStr },
    monthToDate: { start: mtdStart, end: dateStr },
    monthly: { start: prevStart, end: prevEnd },
  };
}

export function summarizeReadings(readings) {
  if (!readings || readings.length === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let sum = 0;

  for (const r of readings) {
    if (r.value > highest) highest = r.value;
    if (r.value < lowest) lowest = r.value;
    sum += r.value;
  }

  const average = Math.round((sum / readings.length) * 10) / 10;
  return {
    highest,
    lowest,
    average,
    count: readings.length,
  };
}

function sortByDateAndSlotAsc(readings) {
  return [...readings].sort((a, b) => {
    const da = formatDateOnly(a.readingDate);
    const db = formatDateOnly(b.readingDate);
    if (da !== db) return da.localeCompare(db);
    return (SLOT_ORDER.get(a.slot) ?? 99) - (SLOT_ORDER.get(b.slot) ?? 99);
  });
}

export async function generateUserReports(userId, dateParam) {
  const selectedDate = dateParam || getTodayDateString();
  if (!isValidDateString(selectedDate)) {
    const err = new Error('Invalid date format. Expected YYYY-MM-DD.');
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = `reports:user:${userId}:date:${selectedDate}`;
  const cached = await getCachedReport(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const ranges = computeDateRanges(selectedDate);

  const [dailyRows, mtdRows, monthlyRows] = await Promise.all([
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: toUtcDate(ranges.daily.start),
      },
    }),
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: {
          gte: toUtcDate(ranges.monthToDate.start),
          lte: toUtcDate(ranges.monthToDate.end),
        },
      },
    }),
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: {
          gte: toUtcDate(ranges.monthly.start),
          lte: toUtcDate(ranges.monthly.end),
        },
      },
    }),
  ]);

  const dailySorted = sortByDateAndSlotAsc(dailyRows).map((r) => ({
    id: r.id,
    date: formatDateOnly(r.readingDate),
    slot: r.slot,
    value: r.value,
  }));

  const mtdSeries = sortByDateAndSlotAsc(mtdRows).map((r) => ({
    id: r.id,
    date: formatDateOnly(r.readingDate),
    slot: r.slot,
    value: r.value,
  }));

  const monthlySeries = sortByDateAndSlotAsc(monthlyRows).map((r) => ({
    id: r.id,
    date: formatDateOnly(r.readingDate),
    slot: r.slot,
    value: r.value,
  }));

  const payload = {
    selectedDate,
    daily: {
      range: ranges.daily,
      ...summarizeReadings(dailyRows),
      readings: dailySorted,
    },
    monthToDate: {
      range: ranges.monthToDate,
      ...summarizeReadings(mtdRows),
      series: mtdSeries,
    },
    monthly: {
      range: ranges.monthly,
      ...summarizeReadings(monthlyRows),
      series: monthlySeries,
    },
  };

  await setCachedReport(cacheKey, payload);
  return { ...payload, cached: false };
}

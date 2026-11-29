export const VALID_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export const SLOT_ORDER = new Map(VALID_SLOTS.map((slot, idx) => [slot, idx]));

export function getTodayDateString(timeZone) {
  if (timeZone && typeof timeZone === 'string') {
    try {
      return new Date().toLocaleDateString('en-CA', { timeZone });
    } catch {
      // Fall back to server default if an invalid IANA timezone is supplied
    }
  }
  return new Date().toLocaleDateString('en-CA');
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function toUtcDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateOnly(dateObj) {
  if (typeof dateObj === 'string') return dateObj.slice(0, 10);
  return dateObj.toISOString().slice(0, 10);
}

export function validateReadingInput({ date, slot, value, timeZone }) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }

  const numericValue = Number(value);
  if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!date || !isValidDateString(date)) {
    return 'Please select a valid date (YYYY-MM-DD).';
  }

  const today = getTodayDateString(timeZone);
  if (date > today) {
    return 'Date cannot be in the future.';
  }

  if (!VALID_SLOTS.includes(slot)) {
    return `Invalid time slot. Must be one of: ${VALID_SLOTS.join(', ')}.`;
  }

  return null;
}

import { useEffect, useState, type FormEvent } from 'react';
import { READING_SLOTS, type Reading, type ReadingSlot } from '../types';
import { Alert, Button, Input, Select } from './ui';

export interface ReadingFormValues {
  date: string;
  slot: ReadingSlot;
  value: number;
}

export interface ReadingFormProps {
  initialReading?: Reading | null;
  existingReadings?: Reading[];
  defaultDate?: string;
  onSubmit: (values: ReadingFormValues) => Promise<void>;
  onCancel?: () => void;
}

export function getTodayLocalDate(): string {
  return new Date().toLocaleDateString('en-CA');
}

export function validateReadingForm(
  date: string,
  slot: ReadingSlot,
  rawValue: string,
  existingReadings: Reading[] = [],
  editingId?: number
): string | null {
  if (rawValue.trim() === '') {
    return 'Please enter a glucose value.';
  }

  const num = Number(rawValue);
  if (!Number.isInteger(num) || num < 40 || num > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  const today = getTodayLocalDate();
  if (!date || date > today) {
    return 'Date cannot be in the future.';
  }

  const sameDayReadings = existingReadings.filter(
    (r) => r.date === date && r.id !== editingId
  );

  if (sameDayReadings.some((r) => r.slot === slot)) {
    return `You already have an ${slot} reading for this date.`;
  }

  if (sameDayReadings.length >= 4) {
    return 'You can add only 4 readings per day.';
  }

  return null;
}

export function ReadingForm({
  initialReading = null,
  existingReadings = [],
  defaultDate,
  onSubmit,
  onCancel,
}: ReadingFormProps) {
  const [date, setDate] = useState(
    initialReading?.date ?? defaultDate ?? getTodayLocalDate()
  );
  const [slot, setSlot] = useState<ReadingSlot>(
    initialReading?.slot ?? READING_SLOTS[0]
  );
  const [value, setValue] = useState(
    initialReading ? String(initialReading.value) : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialReading) {
      setDate(initialReading.date);
      setSlot(initialReading.slot);
      setValue(String(initialReading.value));
    } else {
      setDate(defaultDate ?? getTodayLocalDate());
      setSlot(READING_SLOTS[0]);
      setValue('');
    }
    setError(null);
  }, [initialReading, defaultDate]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const validationError = validateReadingForm(
      date,
      slot,
      value,
      existingReadings,
      initialReading?.id
    );
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ date, slot, value: Number(value) });
      if (!initialReading) {
        setValue('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save reading.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && (
        <Alert tone="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          label="Date"
          type="date"
          name="date"
          max={getTodayLocalDate()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Select
          label="Time slot"
          name="slot"
          value={slot}
          options={READING_SLOTS}
          onChange={(e) => setSlot(e.target.value as ReadingSlot)}
        />
      </div>

      <Input
        label="Blood glucose"
        type="number"
        name="value"
        inputMode="numeric"
        placeholder="e.g. 112"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rightAdornment="mg/dl"
        hint="Whole number between 40 and 600 mg/dl"
      />

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" loading={submitting}>
          {initialReading ? 'Save changes' : 'Add reading'}
        </Button>
      </div>
    </form>
  );
}

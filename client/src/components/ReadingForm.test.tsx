import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getTodayLocalDate, ReadingForm } from './ReadingForm';
import type { Reading } from '../types';

describe('ReadingForm', () => {
  it('shows required error when glucose value is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows range error when glucose value is outside 40–600 or not a whole number', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} />);
    const valueInput = screen.getByLabelText(/blood glucose/i);

    await user.type(valueInput, '30');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );

    await user.clear(valueInput);
    await user.type(valueInput, '120.5');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows future date error when date is after today', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} />);
    const dateInput = screen.getByLabelText(/date/i);
    const valueInput = screen.getByLabelText(/blood glucose/i);

    await user.clear(dateInput);
    await user.type(dateInput, '2099-12-31');
    await user.type(valueInput, '115');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows duplicate slot error when a reading already exists for that slot and date', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const today = getTodayLocalDate();

    const existingReadings: Reading[] = [
      { id: 1, userId: 1, date: today, slot: 'After lunch', value: 140 },
    ];

    render(<ReadingForm existingReadings={existingReadings} onSubmit={onSubmit} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'After lunch');
    await user.type(screen.getByLabelText(/blood glucose/i), '132');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading values', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const today = getTodayLocalDate();

    render(<ReadingForm onSubmit={onSubmit} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'After breakfast');
    await user.type(screen.getByLabelText(/blood glucose/i), '128');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      date: today,
      slot: 'After breakfast',
      value: 128,
    });
  });
});

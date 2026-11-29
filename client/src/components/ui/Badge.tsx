import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'emerald' | 'amber' | 'rose' | 'sky';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-zinc-100 text-zinc-700 border-zinc-200/70',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/70',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/70',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight tabular-nums',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}

export function getGlucoseTone(value: number): { tone: BadgeTone; label: string } {
  if (value < 70) return { tone: 'amber', label: 'Low' };
  if (value <= 140) return { tone: 'emerald', label: 'In range' };
  if (value <= 180) return { tone: 'amber', label: 'Elevated' };
  return { tone: 'rose', label: 'High' };
}

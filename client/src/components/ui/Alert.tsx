import type { ReactNode } from 'react';

export type AlertTone = 'error' | 'success' | 'info';

export interface AlertProps {
  tone?: AlertTone;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_STYLES: Record<AlertTone, string> = {
  error: 'border-rose-200 bg-rose-50/90 text-rose-800',
  success: 'border-emerald-200 bg-emerald-50/90 text-emerald-800',
  info: 'border-zinc-200 bg-zinc-50 text-zinc-700',
};

export function Alert({ tone = 'info', children, onDismiss, className = '' }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={[
        'flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium animate-slide-down',
        ALERT_STYLES[tone],
        className,
      ].join(' ')}
    >
      <div className="leading-relaxed">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="rounded px-1 text-current/60 transition-colors duration-150 hover:text-current cursor-pointer"
        >
          ×
        </button>
      )}
    </div>
  );
}

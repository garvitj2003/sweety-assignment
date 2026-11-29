import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightAdornment?: ReactNode;
}

export function Input({
  label,
  error,
  hint,
  rightAdornment,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-tight text-zinc-700"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          className={[
            'w-full h-10 rounded-lg border bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-400',
            'transition-[border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]',
            'focus:outline-none focus:ring-2',
            rightAdornment ? 'pr-16' : '',
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
              : 'border-zinc-200 hover:border-zinc-300 focus:border-emerald-600 focus:ring-emerald-600/15',
            className,
          ].join(' ')}
          {...props}
        />
        {rightAdornment && (
          <span className="pointer-events-none absolute right-3 text-xs font-medium text-zinc-400">
            {rightAdornment}
          </span>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600 animate-slide-down">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}

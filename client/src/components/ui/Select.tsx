import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
}

export interface SelectProps<T extends string = string>
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  error?: string;
  options: readonly SelectOption<T>[] | readonly T[];
}

export function Select<T extends string = string>({
  label,
  error,
  options,
  id,
  className = '',
  ...props
}: SelectProps<T>) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  const normalized: SelectOption<T>[] = options.map((opt) =>
    typeof opt === 'string' ? { label: opt, value: opt } : opt
  );

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-medium tracking-tight text-zinc-700"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        className={[
          'w-full h-10 rounded-lg border bg-white px-3 text-sm text-zinc-950',
          'transition-[border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]',
          'focus:outline-none focus:ring-2',
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
            : 'border-zinc-200 hover:border-zinc-300 focus:border-emerald-600 focus:ring-emerald-600/15',
          className,
        ].join(' ')}
        {...props}
      >
        {normalized.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 animate-slide-down">
          {error}
        </p>
      )}
    </div>
  );
}

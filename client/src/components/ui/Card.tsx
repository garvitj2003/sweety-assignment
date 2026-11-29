import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className = '', children, ...props }: CardProps) {
  return (
    <div
      className={[
        'rounded-2xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = '', children, ...props }: CardProps) {
  return (
    <div
      className={['flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4', className].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <h2 className={['text-sm font-semibold tracking-tight text-zinc-950', className].join(' ')}>
      {children}
    </h2>
  );
}

export function CardDescription({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <p className={['mt-0.5 text-xs text-zinc-500', className].join(' ')}>{children}</p>;
}

export function CardContent({ className = '', children, ...props }: CardProps) {
  return (
    <div className={['p-5', className].join(' ')} {...props}>
      {children}
    </div>
  );
}

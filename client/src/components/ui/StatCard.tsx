export interface StatTileProps {
  label: string;
  value: number | string | null;
  unit?: string;
}

export function StatTile({ label, value, unit }: StatTileProps) {
  const display = value === null || value === undefined ? '—' : value;

  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 px-3.5 py-2.5">
      <div className="text-[11px] font-medium text-zinc-500">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-xl font-semibold tracking-tight text-zinc-950 tabular-nums">
          {display}
        </span>
        {unit && value !== null && (
          <span className="text-[11px] font-medium text-zinc-400">{unit}</span>
        )}
      </div>
    </div>
  );
}

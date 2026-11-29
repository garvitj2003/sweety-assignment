import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ReportSeriesItem } from '../types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from './ui';

export interface GlucoseChartProps {
  mtdSeries: ReportSeriesItem[];
  monthlySeries: ReportSeriesItem[];
}

export function GlucoseChart({ mtdSeries, monthlySeries }: GlucoseChartProps) {
  const [view, setView] = useState<'mtd' | 'monthly'>('mtd');
  const activeSeries = view === 'mtd' ? mtdSeries : monthlySeries;

  const chartData = activeSeries.map((item) => ({
    label: `${item.date.slice(5)} · ${item.slot.split(' ')[0]}`,
    date: item.date,
    slot: item.slot,
    value: item.value,
  }));

  return (
    <Card>
      <CardHeader className="flex-wrap">
        <div>
          <CardTitle>Glucose trend</CardTitle>
          <CardDescription>
            Readings over time with target range markers (70–140 mg/dl)
          </CardDescription>
        </div>
        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
          <button
            type="button"
            onClick={() => setView('mtd')}
            className={[
              'rounded-md px-3 py-1 text-xs font-medium transition-[background-color,color] duration-150 cursor-pointer',
              view === 'mtd'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800',
            ].join(' ')}
          >
            Month-to-date
          </button>
          <button
            type="button"
            onClick={() => setView('monthly')}
            className={[
              'rounded-md px-3 py-1 text-xs font-medium transition-[background-color,color] duration-150 cursor-pointer',
              view === 'monthly'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800',
            ].join(' ')}
          >
            Previous month
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <EmptyState
            title="No chart data for this period"
            description="Switch periods or log readings to visualize your blood glucose curve."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#71717a' }}
                  tickFormatter={(v: string) => v.slice(5)}
                  axisLine={{ stroke: '#e4e4e7' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[40, 'auto']}
                  tick={{ fontSize: 11, fill: '#71717a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e4e4e7',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [`${value} mg/dl`, 'Glucose']}
                  labelFormatter={(_label, payload) => {
                    const row = payload?.[0]?.payload;
                    return row ? `${row.date} · ${row.slot}` : '';
                  }}
                />
                <ReferenceLine y={140} stroke="#10b981" strokeDasharray="4 4" strokeOpacity={0.6} />
                <ReferenceLine y={70} stroke="#f59e0b" strokeDasharray="4 4" strokeOpacity={0.6} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#059669"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#059669', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#047857' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function CategoryTooltip({ active, payload, valueLabel }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white shadow-xl">
      <div className="mb-1 font-bold">{item.name}</div>
      <div>
        {valueLabel}: <strong>{Number(item.value || 0).toLocaleString()}</strong>
      </div>
      <div>
        Share: <strong>{item.share}%</strong>
      </div>
      <div>
        Cumulative share: <strong>{item.cumulative}%</strong>
      </div>
      {item.subtext && (
        <div className="mt-1 max-w-[210px] text-[10px] text-slate-300">{item.subtext}</div>
      )}
    </div>
  );
}

/**
 * Multi-wave spline area chart displaying actual route category hits,
 * percentage share, and cumulative share across categories.
 */
export default function CategorySplineAreaChart({
  data = [],
  height = 220,
  color = '#2563EB',
  compact = false,
  valueLabel = 'Hits',
}) {
  const chartId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const smallLabels = compact || data.length > 7;

  const chartData = React.useMemo(() => {
    const sum = data.reduce((total, item) => total + Math.max(0, Number(item.value) || 0), 0);
    return data.reduce((acc, item) => {
      const value = Math.max(0, Number(item.value) || 0);
      const prevCumulativeValue = acc.length ? acc[acc.length - 1]._cumValue : 0;
      const cumValue = prevCumulativeValue + value;
      acc.push({
        ...item,
        value,
        _cumValue: cumValue,
        share: sum ? Math.round((value / sum) * 1000) / 10 : 0,
        cumulative: sum ? Math.round((cumValue / sum) * 1000) / 10 : 0,
      });
      return acc;
    }, []);
  }, [data]);

  const drawDot = (props) => {
    const { cx, cy, payload } = props;
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return <g key={payload?.name || 'empty'} />;
    return (
      <circle
        key={`dot-${payload.name}`}
        cx={cx}
        cy={cy}
        r={3.5}
        fill={payload.color || color}
        stroke="#fff"
        strokeWidth={1.5}
      />
    );
  };

  return (
    <div
      className="w-full min-w-0"
      aria-label={`${valueLabel} and percentage by category: ${data
        .map((item) => `${item.name} ${item.value}`)
        .join(', ')}`}
    >
      <div
        className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-slate-600"
        aria-hidden="true"
      >
        <span className="inline-flex items-center gap-1">
          <i className="w-4 border-t-[3px]" style={{ borderColor: color }} />
          {valueLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="w-4 border-t-[3px] border-amber-500" />
          Share %
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="w-4 border-t-[3px] border-indigo-500" />
          Cumulative %
        </span>
      </div>

      <div
        className="overflow-x-auto"
        role="img"
        aria-label="Multi-wave chart of actual route volume, percentage share and cumulative percentage"
      >
        <div style={{ height, minWidth: compact ? 300 : Math.max(300, data.length * 64) }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 12, right: 18, bottom: smallLabels ? 36 : 22, left: -18 }}
            >
              <defs>
                <linearGradient id={`spline-fill-${chartId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                interval={0}
                height={smallLabels ? 61 : 44}
                angle={smallLabels ? -30 : 0}
                textAnchor={smallLabels ? 'end' : 'middle'}
                tickLine={false}
                tick={{ fontSize: smallLabels ? 9 : 10, fill: '#64748B' }}
                tickFormatter={(label) =>
                  String(label).length > (smallLabels ? 14 : 18)
                    ? `${String(label).slice(0, smallLabels ? 13 : 17)}…`
                    : label
                }
              />
              <YAxis
                yAxisId="count"
                allowDecimals={false}
                domain={[0, 'auto']}
                tickLine={false}
                axisLine={false}
                width={34}
                tick={{ fontSize: 10, fill: '#94A3B8' }}
              />
              <YAxis
                yAxisId="percent"
                orientation="right"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(v) => `${v}%`}
                width={38}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: '#94A3B8' }}
              />
              <Tooltip
                cursor={{ stroke: '#94A3B8', strokeDasharray: '3 3' }}
                content={<CategoryTooltip valueLabel={valueLabel} />}
              />
              <Area
                yAxisId="count"
                type="monotone"
                dataKey="value"
                name={valueLabel}
                stroke={color}
                strokeWidth={2.5}
                fill={`url(#spline-fill-${chartId})`}
                dot={drawDot}
                activeDot={{ r: 5, stroke: color, strokeWidth: 2.5 }}
                isAnimationActive={false}
              />
              <Line
                yAxisId="percent"
                type="monotone"
                dataKey="share"
                name="Share %"
                stroke="#F59E0B"
                strokeWidth={2}
                dot={{ r: 2 }}
                isAnimationActive={false}
              />
              <Line
                yAxisId="percent"
                type="monotone"
                dataKey="cumulative"
                name="Cumulative %"
                stroke="#6366F1"
                strokeWidth={1.7}
                strokeDasharray="5 3"
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <table className="sr-only">
        <caption>{valueLabel} by category</caption>
        <thead>
          <tr>
            <th>Category</th>
            <th>{valueLabel}</th>
            <th>Share</th>
            <th>Cumulative share</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((item) => (
            <tr key={item.name}>
              <th>{item.name}</th>
              <td>{item.value}</td>
              <td>{item.share}%</td>
              <td>{item.cumulative}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

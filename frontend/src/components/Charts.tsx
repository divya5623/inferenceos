import React, { useState } from 'react';

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const AreaLineChart: React.FC<{
  data: Record<string, any>[];
  xKey: string;
  series: { key: string; label: string; color: string; fill?: boolean }[];
  yLabels?: string[];
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
}> = ({ data, xKey, series, yLabels, height = 190, valuePrefix = '', valueSuffix = '' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = height;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const allVals = data.flatMap((d) => series.map((s) => Number(d[s.key] || 0)));
  const maxVal = Math.max(1, ...allVals) * 1.15;

  const xAt = (i: number) =>
    data.length <= 1 ? padL + innerW / 2 : padL + (i / (data.length - 1)) * innerW;
  const yAt = (v: number) => padT + innerH - (v / maxVal) * innerH;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible">
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.34" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.02" />
            </linearGradient>
          ))}
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.33, 0.66, 1].map((t, idx) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              {yLabels && yLabels[idx] && (
                <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 text-[10px]">
                  {yLabels[idx]}
                </text>
              )}
            </g>
          );
        })}

        {/* Area & line paths */}
        {series.map((s) => {
          const pts = data.map((d, i) => ({ x: xAt(i), y: yAt(Number(d[s.key] || 0)) }));
          const line = smoothPath(pts);
          const area = `${line} L ${pts[pts.length - 1]?.x ?? padL} ${padT + innerH} L ${pts[0]?.x ?? padL} ${padT + innerH} Z`;
          return (
            <g key={s.key}>
              {s.fill !== false && <path d={area} fill={`url(#grad-${s.key})`} />}
              <path d={line} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        })}

        {/* X Labels & Interactive Hover */}
        {data.map((d, i) => {
          const x = xAt(i);
          return (
            <g key={i}>
              <text x={x} y={h - 6} textAnchor="middle" className="fill-slate-400 text-[10px]">
                {d[xKey]}
              </text>
              <rect
                x={x - innerW / Math.max(2, data.length * 2)}
                y={padT}
                width={innerW / Math.max(1, data.length)}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-pointer"
              />
            </g>
          );
        })}

        {hoverIdx !== null && data[hoverIdx] && (
          <g>
            <line
              x1={xAt(hoverIdx)}
              y1={padT}
              x2={xAt(hoverIdx)}
              y2={padT + innerH}
              stroke="rgba(167,139,250,0.45)"
              strokeDasharray="3 3"
            />
            {series.map((s) => (
              <circle
                key={s.key}
                cx={xAt(hoverIdx)}
                cy={yAt(Number(data[hoverIdx][s.key] || 0))}
                r="4.5"
                fill={s.color}
                stroke="#0f172a"
                strokeWidth="2"
              />
            ))}
          </g>
        )}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div
          className="pointer-events-none absolute top-2 right-3 rounded-xl border border-violet-500/35 bg-[#0c102b]/95 px-3 py-1.5 text-xs shadow-xl"
        >
          <div className="font-semibold text-white">{data[hoverIdx][xKey]}</div>
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-2 text-slate-300">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              <span>{s.label}:</span>
              <span className="font-mono font-semibold text-white">
                {valuePrefix}
                {data[hoverIdx][s.key]}
                {valueSuffix}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const DonutChart: React.FC<{
  items: { name: string; value: number; color: string }[];
  centerLabel?: string;
  centerSub?: string;
}> = ({ items, centerLabel, centerSub }) => {
  const total = Math.max(1, items.reduce((a, b) => a + b.value, 0));
  const r = 46;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="14" />
          {items.map((item) => {
            const dash = (item.value / total) * c;
            const seg = (
              <circle
                key={item.name}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={item.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return seg;
          })}
        </svg>
        {(centerLabel || centerSub) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerLabel && <span className="text-sm font-bold text-white">{centerLabel}</span>}
            {centerSub && <span className="text-[10px] text-slate-400">{centerSub}</span>}
          </div>
        )}
      </div>
      <div className="flex-1 space-y-2">
        {items.map((item) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="font-mono font-semibold text-white">{item.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RadialGauge: React.FC<{
  percentage: number;
  label: string;
  color?: string;
  size?: number;
}> = ({ percentage, label, color = '#10b981', size = 112 }) => {
  const r = 42;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, percentage)) / 100) * c;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="10" />
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-bold text-white">{percentage}%</span>
        <span className="text-[10px] text-slate-400">{label}</span>
      </div>
    </div>
  );
};

export const MiniSparkline: React.FC<{
  values: number[];
  color?: string;
  height?: number;
}> = ({ values, color = '#10b981', height = 38 }) => {
  const w = 180;
  const h = height;
  const min = Math.min(...values);
  const max = Math.max(min + 1, ...values);
  const pts = values.map((v, i) => ({
    x: (i / Math.max(1, values.length - 1)) * w,
    y: h - 4 - ((v - min) / (max - min)) * (h - 8),
  }));
  const line = smoothPath(pts);
  const area = `${line} L ${w} ${h} L 0 ${h} Z`;
  const gid = `sp-${color.replace('#', '')}-${values.length}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-hidden">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const GroupedBarChart: React.FC<{
  items: { label: string; a: number; b: number }[];
  labelA: string;
  labelB: string;
  colorA?: string;
  colorB?: string;
}> = ({ items, labelA, labelB, colorA = '#8b5cf6', colorB = '#38bdf8' }) => {
  const h = 150;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-4 text-xs text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colorA }} />
          {labelA}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colorB }} />
          {labelB}
        </span>
      </div>
      <div className="flex h-[150px] items-end justify-around gap-3 border-b border-slate-700/50 px-2 pb-1">
        {items.map((it) => (
          <div key={it.label} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex h-[120px] items-end gap-1.5">
              <div
                className="w-5 rounded-t-md transition-all duration-300"
                style={{ height: `${Math.max(12, (it.a / 100) * h * 0.78)}px`, backgroundColor: colorA }}
                title={`${labelA}: ${it.a}%`}
              />
              <div
                className="w-5 rounded-t-md transition-all duration-300"
                style={{ height: `${Math.max(12, (it.b / 100) * h * 0.78)}px`, backgroundColor: colorB }}
                title={`${labelB}: ${it.b}%`}
              />
            </div>
            <span className="text-[11px] text-slate-400">{it.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

'use client';
import { useId } from 'react';

const W = 320;

function extent(values: (number | null)[], extra: number[] = []): [number, number] {
  const v = [...values.filter((x): x is number => x !== null), ...extra];
  if (v.length === 0) return [0, 1];
  let lo = Math.min(...v);
  let hi = Math.max(...v);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.12;
  return [Math.max(0, lo - pad), hi + pad];
}

/**
 * Finance-style area line. Nulls break the line, so unlogged days show as gaps, never as zero.
 * With no data at all it draws a faint frame and dotted baseline, so the card never looks broken.
 */
export function AreaLine({ values, height = 110, band, dark = false, labels }: { values: (number | null)[]; height?: number; band?: [number, number?]; dark?: boolean; labels?: [string, string] }) {
  const id = useId().replace(/:/g, '');
  const H = height;
  const bandVals = band ? band.filter((b): b is number => b !== undefined) : [];
  const [lo, hi] = extent(values, bandVals);
  const n = Math.max(2, values.length);
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (v: number) => H - 8 - ((v - lo) / (hi - lo)) * (H - 20);
  const segs: string[] = [];
  let cur: string[] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (cur.length) segs.push(cur.join(' '));
      cur = [];
    } else cur.push(`${cur.length ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`);
  });
  if (cur.length) segs.push(cur.join(' '));
  const stroke = 'currentColor';
  const lastIdx = values.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0).pop();
  const hasData = lastIdx !== undefined;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full ${dark ? 'text-white' : 'text-ink'}`} style={{ height: H }} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={stroke} stopOpacity={0.14} />
            <stop offset="1" stopColor={stroke} stopOpacity={0} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke={stroke} strokeOpacity={0.06} strokeDasharray="2 4" />
        ))}
        {band && bandVals.length > 0 && (
          <rect x="0" width={W} y={y(band[1] ?? hi)} height={Math.max(1, y(band[0]) - y(band[1] ?? hi))} fill={dark ? '#3b82f6' : '#3b82f6'} fillOpacity={0.08} />
        )}
        {!hasData && <line x1="0" x2={W} y1={H - 8} y2={H - 8} stroke={stroke} strokeOpacity={0.25} strokeDasharray="3 5" />}
        {segs.map((d, i) => (
          <g key={i}>
            <path d={`${d} L${d.split(' ').slice(-2)[0]!.replace(/^[ML]/, '')} ${H} L${d.split(' ')[0]!.slice(1)} ${H} Z`} fill={`url(#g${id})`} />
            <path d={d} fill="none" stroke={stroke} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {hasData && <circle cx={x(lastIdx)} cy={y(values[lastIdx] as number)} r={3.2} fill={stroke} />}
      </svg>
      {labels && (
        <div className="mt-1 flex justify-between text-[10.5px] text-faint num">
          <span>{labels[0]}</span>
          <span>{labels[1]}</span>
        </div>
      )}
    </div>
  );
}

export function Bars({ values, target, height = 90, highlightLast = true, dark = false }: { values: (number | null)[]; target?: number; height?: number; highlightLast?: boolean; dark?: boolean }) {
  const H = height;
  const base = 'currentColor';
  const [, hi] = extent(values, target ? [target] : []);
  const n = Math.max(1, values.length);
  const bw = W / n;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full ${dark ? 'text-white' : 'text-ink'}`} style={{ height: H }} preserveAspectRatio="none" aria-hidden>
      {values.map((v, i) => {
        const h = v === null ? 3 : Math.max(3, (v / hi) * (H - 6));
        const last = highlightLast && i === n - 1;
        return (
          <rect
            key={i}
            x={i * bw + bw * 0.18}
            width={bw * 0.64}
            y={H - h}
            height={h}
            rx={Math.min(4, bw * 0.3)}
            fill={v !== null && last ? '#3b82f6' : base}
            fillOpacity={v === null ? (dark ? 0.1 : 0.07) : last ? 1 : target && v >= target ? 0.9 : 0.35}
          />
        );
      })}
      {target !== undefined && <line x1="0" x2={W} y1={H - (target / hi) * (H - 6)} y2={H - (target / hi) * (H - 6)} stroke="#3b82f6" strokeDasharray="4 4" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

export function Sparkline({ values, dark = false }: { values: (number | null)[]; dark?: boolean }) {
  return <AreaLine values={values} height={34} dark={dark} />;
}

/** Activity ring like Apple Fitness, ink on white. */
export function Ring({ pct, size = 96, stroke = 9, children, dark = false }: { pct: number; size?: number; stroke?: number; children?: React.ReactNode; dark?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className={`-rotate-90 ${dark ? 'text-white' : 'text-ink'}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.09} strokeWidth={stroke} />
        {p > 0 && <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * p} ${c}`}
          style={{ transition: 'stroke-dasharray 600ms cubic-bezier(.2,.8,.2,1)' }}
        />}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Weeks as columns, Mon–Sun rows, like a contribution graph. */
export function Heatmap({ days, value }: { days: string[]; value: (day: string) => number }) {
  const weeks: string[][] = [];
  days.forEach((d, i) => {
    const w = Math.floor(i / 7);
    (weeks[w] ??= []).push(d);
  });
  return (
    <div className="flex gap-[3px]">
      {weeks.map((w, i) => (
        <div key={i} className="flex flex-1 flex-col gap-[3px]">
          {w.map((d) => {
            const v = value(d);
            return <div key={d} title={d} className="aspect-square rounded-[4px]" style={{ background: v > 0 ? `rgb(var(--ink) / ${0.12 + v * 0.88})` : 'rgb(var(--ink) / .06)' }} />;
          })}
        </div>
      ))}
    </div>
  );
}

/** Thin progress bar with an optional target tick. */
export function Meter({ value, max, tick, dark = false }: { value: number | null; max: number; tick?: number; dark?: boolean }) {
  const p = value === null ? 0 : Math.min(1, value / max);
  return (
    <div className={`relative h-1.5 w-full rounded-full ${dark ? 'bg-white/10' : 'bg-ink/[.06]'}`}>
      <div className={`absolute inset-y-0 left-0 rounded-full ${dark ? 'bg-white' : 'ink'}`} style={{ width: `${p * 100}%`, transition: 'width 500ms cubic-bezier(.2,.8,.2,1)' }} />
      {tick !== undefined && <div className="absolute -top-1 h-3.5 w-px bg-neuron" style={{ left: `${Math.min(100, (tick / max) * 100)}%` }} />}
    </div>
  );
}

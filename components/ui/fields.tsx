'use client';
import { cx } from './primitives';

/** Big tap targets: − value + . Typing is still allowed for exact numbers. Empty means "not logged", never 0. */
export function Stepper({
  label, value, onChange, step = 1, min = 0, max = 100000, unit, decimals = 0, start,
}: {
  label: string; value: number | null; onChange: (v: number | null) => void; step?: number; min?: number; max?: number; unit?: string; decimals?: number;
  /** Where the first tap lands when nothing is logged yet (e.g. last weigh-in), so − / + never starts from 0 lb. */
  start?: number;
}) {
  const bump = (d: number) => {
    if (value === null && start !== undefined) return onChange(start);
    const base = value ?? 0;
    const next = Math.min(max, Math.max(min, +(base + d).toFixed(decimals)));
    onChange(next);
  };
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-[14px]">{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label={`Less ${label}`} onClick={() => bump(-step)} className="press grid h-9 w-9 place-items-center rounded-full bg-black/[.05] text-[18px] leading-none">−</button>
        <label className="flex h-9 w-[86px] items-center justify-center gap-1 rounded-full border hair bg-white px-2">
          <input
            inputMode={decimals > 0 ? 'decimal' : 'numeric'}
            type="number"
            aria-label={label}
            value={value ?? ''}
            placeholder="—"
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') return onChange(null);
              const n = Number(raw);
              if (Number.isFinite(n)) onChange(n);
            }}
            className="num w-full min-w-0 bg-transparent text-center text-[15px] outline-none placeholder:text-faint"
          />
          {unit && <span className="text-[11px] text-faint">{unit}</span>}
        </label>
        <button type="button" aria-label={`More ${label}`} onClick={() => bump(step)} className="press grid h-9 w-9 place-items-center rounded-full bg-black/[.05] text-[18px] leading-none">+</button>
      </div>
    </div>
  );
}

export function Scale({ label, value, onChange, max = 5 }: { label: string; value: number | null; onChange: (v: number | null) => void; max?: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-[14px]">{label}</span>
      <div className="flex gap-1.5">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={value === n}
            onClick={() => onChange(value === n ? null : n)}
            className={cx('press num h-9 w-9 rounded-full text-[13px]', value === n ? 'ink' : 'bg-black/[.05] text-mute')}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} className="flex w-full items-center justify-between py-2" aria-pressed={!!value}>
      <span className="text-[14px]">{label}</span>
      <span className={cx('relative h-7 w-12 rounded-full transition-colors', value ? 'ink' : 'bg-black/10')}>
        <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform', value ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </span>
    </button>
  );
}

export function TextField({ label, value, onChange, placeholder, multiline = false, max = 500 }: { label: string; value: string | null; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; max?: number }) {
  const cls = 'w-full rounded-2xl border hair bg-white px-3.5 py-2.5 text-[14px] outline-none placeholder:text-faint focus:border-black/30';
  return (
    <label className="block py-1.5">
      <span className="label mb-1.5 block">{label}</span>
      {multiline ? (
        <textarea rows={3} maxLength={max} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cx(cls, 'resize-none')} />
      ) : (
        <input maxLength={max} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cls} />
      )}
    </label>
  );
}

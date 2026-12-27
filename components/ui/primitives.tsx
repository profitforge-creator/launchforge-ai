'use client';
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ');
}

export function Panel({ children, className, ink = false }: { children: ReactNode; className?: string; ink?: boolean }) {
  return <section className={cx(ink ? 'ink rounded-[22px] shadow-[0_24px_50px_-28px_rgba(0,0,0,.6)]' : 'panel', 'relative z-[1]', className)}>{children}</section>;
}

export function SectionHead({ label, right }: { label: string; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <span className="label">{label}</span>
      {right}
    </div>
  );
}

type Variant = 'ink' | 'ghost' | 'soft';
export function Button({ variant = 'ink', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={cx(
        'press inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-medium disabled:opacity-40',
        variant === 'ink' && 'ink shadow-[0_10px_24px_-12px_rgba(0,0,0,.6)]',
        variant === 'ghost' && 'border hair bg-white/80',
        variant === 'soft' && 'bg-black/[.05]',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, dark = false }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; dark?: boolean }) {
  return (
    <div role="tablist" className={cx('flex rounded-full p-1', dark ? 'bg-white/10' : 'bg-black/[.05]')}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={cx(
              'press h-8 flex-1 rounded-full px-3 text-[13px] font-medium',
              on ? (dark ? 'bg-white text-black' : 'bg-white text-ink shadow-[0_2px_8px_-2px_rgba(0,0,0,.18)]') : dark ? 'text-white/60' : 'text-mute',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Round, glassy check. Large hit area so it works one-handed. */
export function Check({ on, onToggle, label, sub }: { on: boolean; onToggle: () => void; label: string; sub?: string }) {
  return (
    <button onClick={onToggle} aria-pressed={on} className="press flex w-full items-center gap-3 py-2.5 text-left">
      <span
        className={cx(
          'grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors',
          on ? 'ink border-transparent' : 'border-black/15 bg-white shadow-[inset_0_1px_2px_rgba(0,0,0,.06)]',
        )}
      >
        {on && (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <path d="M2.5 6.2 5 8.6 9.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx('block text-[14px] leading-snug', on && 'text-mute line-through decoration-black/20')}>{label}</span>
        {sub && <span className="block text-[11.5px] text-faint">{sub}</span>}
      </span>
    </button>
  );
}

export function Pill({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'up' | 'down' | 'ink' | 'blue' }) {
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium',
        tone === 'plain' && 'bg-black/[.05] text-mute',
        tone === 'up' && 'bg-up/10 text-up',
        tone === 'down' && 'bg-down/10 text-down',
        tone === 'ink' && 'ink',
        tone === 'blue' && 'bg-neuron/10 text-neuron',
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton', className)} aria-hidden />;
}

/** Bottom sheet, portalled to <body> so blurred cards above it can't trap its fixed position. Closes on backdrop tap and Escape. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal aria-label={title}>
      <button aria-label="Close" className="absolute inset-0 bg-black/25 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="glass rise relative max-h-[88dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 outline-none">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15" />
        <h2 className="mb-4 font-serif text-[28px] leading-none">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 py-1">
      <span className="text-[14px] font-medium">{title}</span>
      <span className="text-[12.5px] leading-relaxed text-mute">{body}</span>
      {action}
    </div>
  );
}

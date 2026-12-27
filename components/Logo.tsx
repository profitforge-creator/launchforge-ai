import { useId } from 'react';
import { MARK_A, MARK_STAR, STAR_TRANSFORM } from './mark';

export { MARK_A, MARK_STAR, STAR_TRANSFORM };

interface Props {
  size?: number;
  className?: string;
  /** Printed-ink grain. Off for tiny sizes where it only muddies the shape. */
  textured?: boolean;
}

/** The mark: a soft, blocky A with a hand-cut spark at its peak. Textured black ink on white. */
export function Logo({ size = 28, className, textured = true }: Props) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} role="img" aria-label="Apex">
      {textured && (
        <defs>
          <filter id={`ink-${id}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.95" result="speck" />
            <feComposite in="SourceGraphic" in2="speck" operator="in" />
          </filter>
        </defs>
      )}
      <g fill="currentColor" filter={textured ? `url(#ink-${id})` : undefined}>
        <path d={MARK_A} />
        <path d={MARK_STAR} transform={STAR_TRANSFORM} />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className ?? ''}`}>
      <Logo size={26} />
      <span className="font-serif text-[22px] leading-none tracking-tight">Apex</span>
    </span>
  );
}

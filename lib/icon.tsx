import { ImageResponse } from 'next/og';
import { MARK_A, MARK_STAR, STAR_TRANSFORM } from '@/components/mark';

/** App icon: black mark on white, padded for iOS rounding. Rendered at build time, no binary files to keep in sync. */
export function iconResponse(size: number): ImageResponse {
  const pad = Math.round(size * 0.2);
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size - pad * 2} height={size - pad * 2} viewBox="0 0 100 100">
          <path d={MARK_A} fill="#111110" />
          <path d={MARK_STAR} fill="#111110" transform={STAR_TRANSFORM} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}

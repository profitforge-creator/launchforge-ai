'use client';
import { useEffect, useMemo, useState } from 'react';
import { useLife } from '@/lib/store';
import { backgroundUrl } from '@/lib/data/api';
import { rng } from './brain/anatomy';

export const THEME_KEY = 'apex-theme';

/** Applies theme + texture to <html> and draws the chosen background behind the app. */
export function Backdrop() {
  const profile = useLife((s) => s.profile);
  const status = useLife((s) => s.status);
  const [customUrl, setCustomUrl] = useState<string | null>(null);

  useEffect(() => {
    // Before his profile loads, keep whatever theme the page booted with (no flash).
    if (status !== 'ready') return;
    const root = document.documentElement;
    root.dataset.theme = profile.theme;
    root.style.setProperty('--texture', String(profile.texture));
    root.style.setProperty('--dim', String(profile.dim));
    try {
      localStorage.setItem(THEME_KEY, profile.theme);
    } catch {
      /* private mode: theme still applies for this visit */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', profile.theme === 'cave' ? '#070708' : '#fdfdfc');
  }, [profile.theme, profile.texture, profile.dim, status]);

  useEffect(() => {
    let live = true;
    if (profile.background === 'custom' && profile.background_path) {
      backgroundUrl(profile.background_path).then((u) => live && setCustomUrl(u));
    } else setCustomUrl(null);
    return () => {
      live = false;
    };
  }, [profile.background, profile.background_path]);

  if (profile.background === 'grid') return <div className="backdrop bg-grid" aria-hidden />;
  if (profile.background === 'carbon') return <div className="backdrop bg-carbon" aria-hidden />;
  if (profile.background === 'skyline') return <Skyline night={profile.theme === 'cave'} />;
  if (profile.background === 'custom' && customUrl) {
    return (
      <div className="backdrop" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- signed private URL, not optimisable */}
        <img src={customUrl} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'rgb(var(--paper) / var(--dim))' }} />
      </div>
    );
  }
  return null;
}

/** Generic city at night: seeded towers with a few lit windows. */
function Skyline({ night }: { night: boolean }) {
  const towers = useMemo(() => {
    const r = rng(1939);
    const out: { x: number; w: number; h: number; lights: [number, number][]; spire: boolean }[] = [];
    let x = -10;
    while (x < 420) {
      const w = 14 + r() * 34;
      const h = 60 + r() * r() * 260;
      const lights: [number, number][] = [];
      for (let i = 0; i < Math.floor(h / 9); i++) if (r() < 0.16) lights.push([x + 3 + r() * (w - 6), 900 - h + 6 + r() * (h - 10)]);
      out.push({ x, w, h, lights, spire: r() < 0.12 });
      x += w + 1 + r() * 3;
    }
    return out;
  }, []);
  const sky = night ? ['#0a0e18', '#070708'] : ['#f3f2ee', '#fdfdfc'];
  const tower = night ? '#0c0d10' : '#e3e2dc';
  return (
    <div className="backdrop" aria-hidden>
      <svg viewBox="0 0 400 900" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={sky[1]} />
            <stop offset="0.75" stopColor={sky[0]} />
            <stop offset="1" stopColor={sky[1]} />
          </linearGradient>
        </defs>
        <rect width="400" height="900" fill="url(#sky)" />
        {night && <circle cx="300" cy="170" r="70" fill="#6098ff" opacity="0.06" />}
        <g fill={tower} opacity={night ? 1 : 0.9}>
          {towers.map((t, i) => (
            <g key={i}>
              <rect x={t.x} y={900 - t.h} width={t.w} height={t.h} />
              {t.spire && <rect x={t.x + t.w / 2 - 0.6} y={900 - t.h - 28} width={1.2} height={28} />}
            </g>
          ))}
        </g>
        {night && (
          <g fill="#f5d58a">
            {towers.flatMap((t, i) => t.lights.map(([lx, ly], j) => <rect key={`${i}-${j}`} x={lx} y={ly} width={1.6} height={2.2} opacity={0.35 + ((i + j) % 4) * 0.12} />))}
          </g>
        )}
      </svg>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(var(--paper) / 0.86) 0%, rgb(var(--paper) / 0.55) 55%, rgb(var(--paper) / 0.2) 100%)' }} />
    </div>
  );
}

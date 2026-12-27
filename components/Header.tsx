'use client';
import { useLife } from '@/lib/store';
import { Wordmark } from './Logo';

const iconBtn = 'press grid h-9 w-9 place-items-center rounded-full border hair bg-surface/80 backdrop-blur';

export function Header() {
  const { screen, open, profile, saveProfile } = useLife();
  return (
    <header className="relative z-[2] mb-4 flex h-11 items-center justify-between">
      {screen ? (
        <button onClick={() => open(null)} className="press flex items-center gap-1.5 text-[14px] font-medium" aria-label="Back">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
      ) : (
        <Wordmark />
      )}
      <div className="flex gap-2">
        <button
          aria-label={profile.theme === 'cave' ? 'Switch to white' : 'Switch to black'}
          onClick={() => void saveProfile({ theme: profile.theme === 'cave' ? 'wayne' : 'cave' })}
          className={iconBtn}
        >
          {profile.theme === 'cave' ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
              <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
              <path d="M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          )}
        </button>
        <button aria-label="Settings" onClick={() => open('settings')} className={iconBtn}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            {/* Sliders, so it can't be mistaken for the sun on the theme switch */}
            <path d="M2.5 4.5h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="5.5" cy="4.5" r="1.7" fill="rgb(var(--surface))" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="10.5" cy="11.5" r="1.7" fill="rgb(var(--surface))" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
      </div>
    </header>
  );
}

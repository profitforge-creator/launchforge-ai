'use client';
import { useLife, type Tab } from '@/lib/store';
import { cx } from './ui/primitives';

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: 'home', label: 'Today', icon: <path d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z" /> },
  { key: 'ops', label: 'Ops', icon: <><rect x="3" y="3" width="6" height="6" rx="1.5" /><rect x="11" y="3" width="6" height="6" rx="1.5" /><rect x="3" y="11" width="6" height="6" rx="1.5" /><rect x="11" y="11" width="6" height="6" rx="1.5" /></> },
  { key: 'levels', label: 'Levels', icon: <path d="M4 16V12h3v4M8.5 16V8h3v8M13 16V4h3v12" /> },
  { key: 'body', label: 'Body', icon: <><path d="M10 16.5c-3.6 0-6-2.6-6-6.3 0-2.9 1.8-4.8 4-4.8 1 0 1.5.4 2 .4s1-.4 2-.4c2.2 0 4 1.9 4 4.8 0 3.7-2.4 6.3-6 6.3z" /><path d="M10 5.6c0-1.6.8-2.6 2.2-3" /></> },
  { key: 'brain', label: 'Brain', icon: <path d="M8 4.5a2.5 2.5 0 0 0-4.6 1.4A2.6 2.6 0 0 0 3.6 11a2.7 2.7 0 0 0 4.4 3.6V4.5zM12 4.5a2.5 2.5 0 0 1 4.6 1.4 2.6 2.6 0 0 1-.2 5.1 2.7 2.7 0 0 1-4.4 3.6V4.5z" /> },
];

export function TabBar() {
  const { tab, screen, setTab } = useLife();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+10px)]">
      <div className="glass flex w-full max-w-[488px] items-center justify-between rounded-full p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.45)]">
        {TABS.map((t) => {
          const on = t.key === tab && !screen;
          return (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={on ? 'page' : undefined}
              className={cx('press flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-medium', on ? 'ink' : 'text-mute')}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {t.icon}
              </svg>
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

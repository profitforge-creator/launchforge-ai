'use client';
import { useState } from 'react';
import { Wordmark } from './Logo';
import { Button, Sheet } from './ui/primitives';

export function Header({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="relative z-[2] mb-4 flex h-11 items-center justify-between">
      <Wordmark />
      <button aria-label="Account" onClick={() => setOpen(true)} className="press grid h-9 w-9 place-items-center rounded-full border hair bg-white/80">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <circle cx="8" cy="5.5" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2.8 14c.8-2.6 2.9-4 5.2-4s4.4 1.4 5.2 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Account">
        <p className="mb-1 text-[13px] text-mute">Signed in as</p>
        <p className="mb-5 truncate text-[15px]">{email}</p>
        <p className="mb-5 text-[12.5px] leading-relaxed text-mute">
          Your logs are stored in your own database and locked to this account. Add Apex to your Home Screen from Safari’s Share menu to use it like an app.
        </p>
        <Button variant="ghost" className="w-full" onClick={onSignOut}>
          Sign out
        </Button>
      </Sheet>
    </header>
  );
}

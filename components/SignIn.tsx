'use client';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { supabase } from '@/lib/supabase/client';
import { Logo } from './Logo';
import { Button, Segmented } from './ui/primitives';

const creds = z.object({
  email: z.string().trim().email('Enter a valid email.'),
  password: z.string().min(8, 'Use at least 8 characters.').max(72),
  name: z.string().trim().max(40),
});

export function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = creds.safeParse({ email, password, name });
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message ?? 'Check the form.');
    setBusy(true);
    try {
      const db = supabase();
      if (mode === 'in') {
        const { error } = await db.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
        if (error) throw error;
      } else {
        // Account creation goes through a one-owner function: no confirmation email, and nobody else can claim it later.
        const res = await fetch(`${process.env.NEXT_PUBLIC_APEX_SUPABASE_URL}/functions/v1/claim-account`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: process.env.NEXT_PUBLIC_APEX_SUPABASE_KEY ?? '' },
          body: JSON.stringify(parsed.data),
        });
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(body.error ?? 'Couldn’t create the account. Try again.');
        const { error } = await db.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
        if (error) throw error;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Couldn’t sign in. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'h-12 w-full rounded-2xl border hair bg-surface px-4 text-[15px] outline-none placeholder:text-faint focus:border-ink/30';

  return (
    <div className="relative z-[1] mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center px-6 py-10">
      <div className="rise">
        <Logo size={64} className="mb-8" />
        <h1 className="font-serif text-[46px] leading-[0.95] tracking-tight">
          Your life,
          <br />
          <em>measured.</em>
        </h1>
        <p className="mb-8 mt-3 text-[14px] leading-relaxed text-mute">Habits, food, focus and the work you’re building. Week one is just measuring.</p>

        <form onSubmit={submit} className="space-y-3">
            <Segmented value={mode} onChange={setMode} options={[{ value: 'in', label: 'Sign in' }, { value: 'up', label: 'Create account' }]} />
            {mode === 'up' && <input className={field} placeholder="What should Apex call you?" autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />}
            <input className={field} type="email" placeholder="Email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className={field} type="password" placeholder="Password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <Button type="submit" disabled={busy} className="!h-12 w-full">
              {busy ? 'One sec…' : mode === 'in' ? 'Sign in' : 'Create account'}
            </Button>
        </form>
      </div>
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Session } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { ConfigError, supabase } from '@/lib/supabase/client';
import { useLife } from '@/lib/store';
import { isoDay } from '@/lib/dates';
import { SignIn } from './SignIn';
import { TabBar } from './TabBar';
import { Header } from './Header';
import { Button, Skeleton } from './ui/primitives';
import { TodayView } from '@/views/TodayView';
import { LogView } from '@/views/LogView';
import { HabitsView } from '@/views/HabitsView';
import { FoodView } from '@/views/FoodView';
import { OpsView } from '@/views/OpsView';
import { LevelsView } from '@/views/LevelsView';
import { SettingsView } from '@/views/SettingsView';
import { Backdrop } from './Backdrop';

// three.js is heavy; only download it when the Brain tab opens.
const BrainView = dynamic(() => import('@/views/BrainView').then((m) => m.BrainView), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full rounded-[22px]" />,
});

type AuthState = { kind: 'checking' } | { kind: 'out' } | { kind: 'in'; session: Session } | { kind: 'misconfigured'; message: string };

export function AppShell() {
  const [auth, setAuth] = useState<AuthState>({ kind: 'checking' });
  const { load, reset } = useLife();

  useEffect(() => {
    let db;
    try {
      db = supabase();
    } catch (e) {
      setAuth({ kind: 'misconfigured', message: e instanceof ConfigError ? e.message : 'Could not start.' });
      return;
    }
    db.auth.getSession().then(({ data }) => setAuth(data.session ? { kind: 'in', session: data.session } : { kind: 'out' }));
    const { data: sub } = db.auth.onAuthStateChange((_event, session) => {
      setAuth(session ? { kind: 'in', session } : { kind: 'out' });
      if (!session) reset();
    });
    return () => sub.subscription.unsubscribe();
  }, [reset]);

  const userId = auth.kind === 'in' ? auth.session.user.id : null;
  useEffect(() => {
    if (userId) void load();
  }, [userId, load]);

  // Coming back to the app after midnight (or after a while) should show the new day.
  useEffect(() => {
    if (!userId) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible' && useLife.getState().today !== isoDay()) void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [userId, load]);

  if (auth.kind === 'misconfigured') {
    return (
      <Centered>
        <p className="text-[14px] text-mute">{auth.message}</p>
      </Centered>
    );
  }
  if (auth.kind === 'checking') return <LoadingScreen />;
  if (auth.kind === 'out') return <SignIn />;

  const name = (auth.session.user.user_metadata as { name?: string } | undefined)?.name ?? null;
  return (
    <Dashboard
      name={name}
      email={auth.session.user.email ?? ''}
      onSignOut={async () => {
        const { error: e } = await supabase().auth.signOut();
        if (e) toast.error(e.message);
      }}
    />
  );
}

/** The signed-in app. Separate from auth so the preview harness can render the exact same screens. */
export function Dashboard({ name, email, onSignOut }: { name: string | null; email: string; onSignOut: () => void }) {
  const { status, error, tab, screen, load, profile } = useLife();
  const view = screen ?? tab;
  return (
    <>
      <Backdrop />
      <div className="relative z-[1] mx-auto min-h-dvh max-w-[520px] px-4 pb-[calc(env(safe-area-inset-bottom)+96px)] pt-[calc(env(safe-area-inset-top)+10px)]">
        <Header />
        {status === 'error' ? (
          <div className="panel mt-6 p-5">
            <p className="mb-3 text-[14px] text-mute">{error}</p>
            <Button onClick={() => void load()}>Try again</Button>
          </div>
        ) : status !== 'ready' ? (
          <LoadingBody />
        ) : (
          <main key={view} className="rise">
            {view === 'home' && <TodayView name={profile.display_name ?? name} />}
            {view === 'ops' && <OpsView />}
            {view === 'levels' && <LevelsView />}
            {view === 'body' && <FoodView />}
            {view === 'brain' && <BrainView />}
            {view === 'log' && <LogView />}
            {view === 'habits' && <HabitsView />}
            {view === 'settings' && <SettingsView email={email} onSignOut={onSignOut} />}
          </main>
        )}
        <TabBar />
      </div>
    </>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="relative z-[1] grid min-h-dvh place-items-center px-8 text-center">{children}</div>;
}

function LoadingScreen() {
  return (
    <div className="relative z-[1] mx-auto max-w-[520px] px-4 pt-[calc(env(safe-area-inset-top)+14px)]">
      <Skeleton className="mb-6 h-8 w-28" />
      <LoadingBody />
    </div>
  );
}

function LoadingBody() {
  return (
    <div className="mt-4 space-y-3" aria-busy>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-[150px] w-full rounded-[22px]" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-28 rounded-[20px]" />
        <Skeleton className="h-28 rounded-[20px]" />
      </div>
      <Skeleton className="h-48 w-full rounded-[20px]" />
    </div>
  );
}

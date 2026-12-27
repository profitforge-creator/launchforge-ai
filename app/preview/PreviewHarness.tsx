'use client';
import { useEffect } from 'react';
import { Dashboard } from '@/components/AppShell';
import { useLife } from '@/lib/store';
import { isoDay } from '@/lib/dates';

/** Preview-only: empty week-1 store; settings changes stay in memory instead of hitting the database. */
export function PreviewHarness() {
  useEffect(() => {
    useLife.setState({
      status: 'ready',
      today: isoDay(),
      saveProfile: async (patch) => {
        useLife.setState((s) => ({ profile: { ...s.profile, ...patch } }));
        return true;
      },
    });
  }, []);
  return <Dashboard name={null} email="preview" onSignOut={() => undefined} />;
}

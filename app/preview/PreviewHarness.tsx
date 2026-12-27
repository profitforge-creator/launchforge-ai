'use client';
import { useEffect } from 'react';
import { Dashboard } from '@/components/AppShell';
import { useLife } from '@/lib/store';
import { isoDay } from '@/lib/dates';

export function PreviewHarness() {
  useEffect(() => {
    useLife.setState({ status: 'ready', today: isoDay() });
  }, []);
  return <Dashboard name={null} email="preview" onSignOut={() => undefined} />;
}

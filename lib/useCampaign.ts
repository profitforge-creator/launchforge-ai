'use client';
import { useMemo } from 'react';
import { useLife } from './store';
import { campaignState } from './campaign';
import { buildPlan, currentWeight } from './personal';

/** Campaign + personal plan derived from the store, memoised so every tab reads the same numbers. */
export function useDerived() {
  const { logs, habits, reviews, projects, checks, profile } = useLife();
  const plan = useMemo(
    () => buildPlan({ weightLb: currentWeight(logs, profile.weight_lb), heightIn: profile.height_in, goal: profile.goal, sessionsPerWeek: 6, logs }),
    [logs, profile.weight_lb, profile.height_in, profile.goal],
  );
  const campaign = useMemo(
    () => campaignState({ logs, habits, reviews, projects, checks: new Set(checks), proteinFloor: plan.proteinFloor }),
    [logs, habits, reviews, projects, checks, plan.proteinFloor],
  );
  return { plan, campaign };
}

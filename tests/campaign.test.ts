import { describe, expect, it } from 'vitest';
import { LEVELS, campaignState, missionDone, type CampaignData } from '@/lib/campaign';
import { emptyDaily, emptyWeekly } from '@/lib/types';

const empty = (): CampaignData => ({ logs: [], habits: [], reviews: [], projects: [], checks: new Set() });

describe('campaign', () => {
  it('starts at level 1 with nothing done', () => {
    const s = campaignState(empty());
    expect(s.current.level.n).toBe(1);
    expect(s.rank).toBe(0);
    expect(s.levels[1]!.unlocked).toBe(false);
  });
  it('measures auto missions from logs', () => {
    const d = empty();
    d.logs = Array.from({ length: 7 }, (_, i) => emptyDaily(`2027-01-0${i + 1}`));
    expect(missionDone(LEVELS[0]!.missions[0]!, d)).toBe(true);
  });
  it('clears a level at its required count and unlocks the next', () => {
    const d = empty();
    for (const m of LEVELS[0]!.missions.slice(0, 6)) d.checks.add(m.key);
    const s = campaignState(d);
    expect(s.levels[0]!.cleared).toBe(true);
    expect(s.current.level.n).toBe(2);
    expect(s.rank).toBe(1);
  });
  it('a later level never clears before the one before it', () => {
    const d = empty();
    for (const m of LEVELS[1]!.missions) d.checks.add(m.key);
    const s = campaignState(d);
    expect(s.levels[1]!.cleared).toBe(false);
    expect(s.current.level.n).toBe(1);
  });
  it('waist drop compares against the first measure', () => {
    const d = empty();
    d.reviews = [{ ...emptyWeekly('2027-01-04'), waist_in: 31 }, { ...emptyWeekly('2027-02-01'), waist_in: 30.5 }];
    const m = LEVELS[2]!.missions.find((x) => x.key === 'l3_waist')!;
    expect(missionDone(m, d)).toBe(true);
  });
});

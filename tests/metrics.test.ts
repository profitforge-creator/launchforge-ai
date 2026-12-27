import { describe, expect, it } from 'vitest';
import { addDays, weekStart, isoDay } from '@/lib/dates';
import { alerts, average, baseline, currentGate, funnel, habitTest, level, streak, totalXp, xpForDay } from '@/lib/metrics';
import { emptyDaily, emptyWeekly, type HabitCheck } from '@/lib/types';

const today = '2027-01-14'; // Thursday

function h(day: string, done: string[]): HabitCheck {
  return { check_date: day, done };
}

describe('dates', () => {
  it('weeks start Monday', () => {
    expect(weekStart('2027-01-14')).toBe('2027-01-11');
    expect(weekStart('2027-01-17')).toBe('2027-01-11');
    expect(weekStart('2027-01-18')).toBe('2027-01-18');
  });
  it('crosses DST without drifting', () => {
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14');
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15');
  });
  it('uses the Eastern calendar day', () => {
    expect(isoDay(new Date('2027-01-15T03:30:00Z'))).toBe('2027-01-14');
  });
});

describe('streak', () => {
  it('does not break on an unlogged today', () => {
    const t = habitTest([h(addDays(today, -1), ['chess']), h(addDays(today, -2), ['chess'])], 'chess');
    expect(streak(t, today)).toBe(2);
  });
  it('forgives one honest miss per week', () => {
    const hs = [h('2027-01-13', ['chess']), h('2027-01-12', ['reading']), h('2027-01-11', ['chess'])];
    expect(streak(habitTest(hs, 'chess'), today)).toBe(2);
  });
  it('a second miss in the same week breaks it', () => {
    const hs = [h('2027-01-13', ['chess']), h('2027-01-12', ['reading']), h('2027-01-11', ['reading']), h('2027-01-10', ['chess'])];
    expect(streak(habitTest(hs, 'chess'), today)).toBe(1);
  });
  it('an unlogged day always breaks', () => {
    const hs = [h('2027-01-13', ['chess']), h('2027-01-11', ['chess'])];
    expect(streak(habitTest(hs, 'chess'), today)).toBe(1);
  });
});

describe('xp', () => {
  it('scores habits and caps conversations at 30', () => {
    const log = { ...emptyDaily(today), user_convos: 5 };
    expect(xpForDay(['trained', 'shipped', 'chess', 'reading', 'sunlight'], log)).toBe(30 + 40 + 20 + 15 + 10 + 30);
  });
  it('adds weekly reviews and new paying users only once', () => {
    const r1 = { ...emptyWeekly('2027-01-04'), paying_users: 2 };
    const r2 = { ...emptyWeekly('2027-01-11'), paying_users: 3 };
    expect(totalXp([], [], [r1, r2])).toBe(200 + 3 * 200);
  });
  it('levels every 1000', () => {
    expect(level(2350)).toEqual({ level: 3, into: 350, pct: 0.35 });
  });
});

describe('baseline', () => {
  it('starts empty, never fakes a start date', () => {
    expect(baseline([], [], today)).toEqual({ startedOn: null, dayNumber: 0, inWeekOne: true });
  });
  it('counts days from first log', () => {
    expect(baseline([emptyDaily('2027-01-10')], [], today).dayNumber).toBe(5);
    expect(baseline([emptyDaily('2027-01-01')], [], today).inWeekOne).toBe(false);
  });
  it('average ignores blanks', () => {
    expect(average([{ ...emptyDaily('a'), protein_g: 150 }, emptyDaily('b'), { ...emptyDaily('c'), protein_g: 170 }], 'protein_g')).toBe(160);
    expect(average([emptyDaily('a')], 'protein_g')).toBeNull();
  });
});

describe('gates and funnel', () => {
  it('gate 1 until first dollar', () => {
    expect(currentGate([])).toBe(1);
    expect(currentGate([{ ...emptyWeekly('2027-01-04'), revenue: 20, paying_users: 2 }])).toBe(2);
    expect(currentGate([{ ...emptyWeekly('2027-01-04'), mrr: 3000, paying_users: 150 }])).toBe(3);
  });
  it('finds the zero step', () => {
    const r = { ...emptyWeekly('2027-01-04'), views: 5000, signups: 40, activated: 0, paying_users: 0 };
    expect(funnel(r).zeroStep?.key).toBe('activated');
    expect(funnel(undefined).zeroStep).toBeNull();
  });
});

describe('alerts', () => {
  it('stays quiet in week 1 apart from the SAT deadline', () => {
    const logs = [1, 2, 3].map((i) => ({ ...emptyDaily(addDays(today, -i)), protein_g: 100, sleep_hrs: 5 }));
    const a = alerts({ logs, habits: [], reviews: [], today, inWeekOne: true });
    expect(a.map((x) => x.key)).toEqual(['sat']);
  });
  it('flags protein and sleep after week 1', () => {
    const logs = [1, 2, 3].map((i) => ({ ...emptyDaily(addDays(today, -i)), protein_g: 100, sleep_hrs: 5, posts_shipped: 1 }));
    const keys = alerts({ logs, habits: [], reviews: [], today, inWeekOne: false }).map((x) => x.key);
    expect(keys).toContain('protein');
    expect(keys).toContain('sleep');
    expect(keys).not.toContain('post');
  });
});

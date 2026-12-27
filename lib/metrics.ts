import { addDays, daysBetween, lastNDays, weekStart } from './dates';
import { HABITS, PROTEIN_TARGET, SAT_REGISTER_BY, XP_PER_LEVEL } from './plan';
import type { DailyLog, DailyNumberKey, HabitCheck, WeeklyReview } from './types';

export interface Baseline {
  /** First day anything was logged, or null before any data. */
  startedOn: string | null;
  /** 1–7 during week 1, then 8+. */
  dayNumber: number;
  inWeekOne: boolean;
}

export function baseline(logs: DailyLog[], habits: HabitCheck[], today: string): Baseline {
  const days = [...logs.map((l) => l.log_date), ...habits.filter((h) => h.done.length > 0).map((h) => h.check_date)].sort();
  const startedOn = days[0] ?? null;
  if (!startedOn) return { startedOn: null, dayNumber: 0, inWeekOne: true };
  const dayNumber = daysBetween(startedOn, today) + 1;
  return { startedOn, dayNumber, inWeekOne: dayNumber <= 7 };
}

/** Average of the non-empty values; null when nothing was logged (never a fake zero). */
export function average(logs: DailyLog[], key: DailyNumberKey): number | null {
  const vals = logs.map((l) => l[key]).filter((v): v is number => typeof v === 'number');
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** One value per day for charts; null where nothing was logged so lines break instead of lying. */
export function series(logs: DailyLog[], key: DailyNumberKey, days: string[]): (number | null)[] {
  const byDay = new Map(logs.map((l) => [l.log_date, l]));
  return days.map((d) => {
    const v = byDay.get(d)?.[key];
    return typeof v === 'number' ? v : null;
  });
}

export type DayTest = (day: string) => 'hit' | 'miss' | 'unlogged';

/**
 * Streak per the pack: consecutive hit days back from today. Today counts only once hit, so an
 * evening not yet logged never shows as broken. Grace: one honestly-logged miss per Mon–Sun week
 * is forgiven (doesn't add, doesn't break). An unlogged day always breaks.
 */
export function streak(test: DayTest, today: string, maxDays = 400): number {
  let count = 0;
  const graceUsed = new Set<string>();
  for (let i = 0; i < maxDays; i++) {
    const day = addDays(today, -i);
    const r = test(day);
    if (r === 'hit') {
      count++;
      continue;
    }
    if (i === 0) continue;
    const wk = weekStart(day);
    if (r === 'miss' && !graceUsed.has(wk)) {
      graceUsed.add(wk);
      continue;
    }
    break;
  }
  return count;
}

export function habitTest(habits: HabitCheck[], key: string): DayTest {
  const byDay = new Map(habits.map((h) => [h.check_date, h.done]));
  return (day) => {
    const done = byDay.get(day);
    if (!done || done.length === 0) return 'unlogged';
    return done.includes(key) ? 'hit' : 'miss';
  };
}

export function proteinTest(logs: DailyLog[], target = PROTEIN_TARGET): DayTest {
  const byDay = new Map(logs.map((l) => [l.log_date, l.protein_g]));
  return (day) => {
    const v = byDay.get(day);
    if (v === undefined || v === null) return 'unlogged';
    return v >= target ? 'hit' : 'miss';
  };
}

export function anyHabitTest(habits: HabitCheck[], keys: string[]): DayTest {
  const byDay = new Map(habits.map((h) => [h.check_date, h.done]));
  return (day) => {
    const done = byDay.get(day);
    if (!done || done.length === 0) return 'unlogged';
    return keys.some((k) => done.includes(k)) ? 'hit' : 'miss';
  };
}

const HABIT_XP = new Map(HABITS.map((h) => [h.key, h.xp]));

/** XP rewards inputs he controls (pack §9). Outcomes (revenue, Elo, waist) are tracked, never farmed. */
export function xpForDay(done: string[], log: DailyLog | undefined): number {
  let xp = 0;
  for (const k of new Set(done)) xp += HABIT_XP.get(k) ?? 0;
  if (log?.user_convos) xp += Math.min(30, log.user_convos * 10);
  return xp;
}

export function totalXp(habits: HabitCheck[], logs: DailyLog[], reviews: WeeklyReview[]): number {
  const logByDay = new Map(logs.map((l) => [l.log_date, l]));
  const days = new Set([...habits.map((h) => h.check_date), ...logs.map((l) => l.log_date)]);
  const habitByDay = new Map(habits.map((h) => [h.check_date, h.done]));
  let xp = 0;
  for (const d of days) xp += xpForDay(habitByDay.get(d) ?? [], logByDay.get(d));
  xp += reviews.length * 100;
  const sorted = [...reviews].sort((a, b) => a.week_start.localeCompare(b.week_start));
  let prevPaying = 0;
  for (const r of sorted) {
    if (r.paying_users !== null) {
      xp += Math.max(0, r.paying_users - prevPaying) * 200;
      prevPaying = Math.max(prevPaying, r.paying_users);
    }
  }
  return xp;
}

export function level(xp: number): { level: number; into: number; pct: number } {
  const lvl = Math.floor(xp / XP_PER_LEVEL) + 1;
  const into = xp % XP_PER_LEVEL;
  return { level: lvl, into, pct: into / XP_PER_LEVEL };
}

/** Which money gate (1–5) he is working on, from the latest weekly numbers. */
export function currentGate(reviews: WeeklyReview[]): number {
  const latest = [...reviews].sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
  const everPaid = reviews.some((r) => (r.revenue ?? 0) > 0 || (r.mrr ?? 0) > 0);
  if (!everPaid) return 1;
  const paying = Math.max(0, ...reviews.map((r) => r.paying_users ?? 0));
  if (paying < 10) return 2;
  const monthly = latest?.mrr ?? (latest?.revenue ?? 0) * 4.33;
  if (monthly < 10_000) return 3;
  if (monthly < 100_000) return 4;
  return 5;
}

export interface FunnelStep {
  key: 'views' | 'signups' | 'activated' | 'paying_users';
  label: string;
  value: number | null;
}

export function funnel(review: WeeklyReview | undefined): { steps: FunnelStep[]; zeroStep: FunnelStep | null } {
  const steps: FunnelStep[] = [
    { key: 'views', label: 'Views', value: review?.views ?? null },
    { key: 'signups', label: 'Signups', value: review?.signups ?? null },
    { key: 'activated', label: 'Activated', value: review?.activated ?? null },
    { key: 'paying_users', label: 'Paying', value: review?.paying_users ?? null },
  ];
  const zeroStep = review ? steps.find((s) => s.value === 0) ?? null : null;
  return { steps, zeroStep };
}

export interface Alert {
  key: string;
  tone: 'warn' | 'info';
  text: string;
}

/** Pack §9 alerts. Silent during week 1 except the hard SAT deadline. */
export function alerts(args: { logs: DailyLog[]; habits: HabitCheck[]; reviews: WeeklyReview[]; today: string; inWeekOne: boolean; proteinFloor?: number }): Alert[] {
  const { logs, habits, reviews, today, inWeekOne } = args;
  const floor = args.proteinFloor ?? 140;
  const out: Alert[] = [];
  const daysLeft = daysBetween(today, SAT_REGISTER_BY);
  if (daysLeft >= 0 && daysLeft <= 60) out.push({ key: 'sat', tone: daysLeft <= 14 ? 'warn' : 'info', text: `SAT registration closes in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (Feb 19).` });
  if (inWeekOne) return out;

  const byDay = new Map(logs.map((l) => [l.log_date, l]));
  const last3 = lastNDays(addDays(today, -1), 3).map((d) => byDay.get(d));
  if (last3.every((l) => l?.protein_g != null && l.protein_g < floor)) out.push({ key: 'protein', tone: 'warn', text: `Protein under ${floor}g three days running.` });
  if (last3.every((l) => l?.sleep_hrs != null && l.sleep_hrs < 7)) out.push({ key: 'sleep', tone: 'warn', text: 'Sleep under 7h three nights running.' });

  const hb = new Map(habits.map((h) => [h.check_date, h.done]));
  const noPost = lastNDays(addDays(today, -1), 2).every((d) => {
    const done = hb.get(d);
    const posts = byDay.get(d)?.posts_shipped;
    return (done ? !done.includes('posted') : true) && !posts;
  });
  if (noPost) out.push({ key: 'post', tone: 'warn', text: 'No post in 2 days.' });

  const sorted = [...reviews].sort((a, b) => b.week_start.localeCompare(a.week_start));
  const waists = sorted.map((r) => r.waist_in).filter((w): w is number => w !== null).slice(0, 3);
  if (waists.length === 3 && waists[0]! > waists[1]! && waists[1]! > waists[2]!) out.push({ key: 'waist', tone: 'warn', text: 'Waist up two weeks in a row. Adjust calories −200.' });
  const elos = sorted.map((r) => r.chess_elo).filter((e): e is number => e !== null).slice(0, 2);
  if (elos.length === 2 && elos[1]! - elos[0]! > 50) out.push({ key: 'elo', tone: 'warn', text: `Elo dropped ${elos[1]! - elos[0]!}. Review your blunders.` });
  const { zeroStep } = funnel(sorted[0]);
  if (zeroStep) out.push({ key: 'funnel', tone: 'warn', text: `Funnel is zero at ${zeroStep.label.toLowerCase()}, so revenue is zero. Fix that step first.` });
  return out;
}

/** 0–1 completion of a set of habits over the last `n` days, for the brain and heatmaps. */
export function completion(habits: HabitCheck[], keys: string[], today: string, n = 14): number {
  if (keys.length === 0) return 0;
  const byDay = new Map(habits.map((h) => [h.check_date, h.done]));
  let hit = 0;
  for (const d of lastNDays(today, n)) {
    const done = byDay.get(d) ?? [];
    hit += keys.filter((k) => done.includes(k)).length;
  }
  return hit / (keys.length * n);
}

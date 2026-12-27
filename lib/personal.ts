/**
 * Personalisation: turns his weigh-in (and, once he has 7 days of food logs, his real intake) into daily
 * targets. Formulas are starting estimates the pack says to revise from waist + photos, so every output
 * says where it came from.
 */
import type { DailyLog } from './types';

export type Goal = 'recomp' | 'cut' | 'lean_gain';

export interface PlanInput {
  weightLb: number | null;
  heightIn: number | null;
  goal: Goal;
  /** Gym + track sessions per week (his split is 6). */
  sessionsPerWeek: number;
  logs: DailyLog[];
}

export interface Range {
  min: number;
  max: number;
}

export interface PersonalPlan {
  ready: boolean;
  weightLb: number | null;
  protein: Range;
  calories: Range | null;
  maintenance: { kcal: number; source: 'measured' | 'estimate' } | null;
  fat: Range | null;
  carbs: Range | null;
  waterL: number;
  fiber: Range;
  perMealProtein: number | null;
  /** 3 days under this = protein alert (≈0.8 g/lb). */
  proteinFloor: number;
  bmi: number | null;
}

const round5 = (n: number) => Math.round(n / 5) * 5;
const round50 = (n: number) => Math.round(n / 50) * 50;

/** Pack defaults when nothing is known yet (174 lb in Nov): 160–180g, ~3 L. */
const FALLBACK_PROTEIN: Range = { min: 160, max: 180 };

/** Real maintenance = average calories over at least 7 logged days, if weight held steady (±3 lb). */
export function measuredMaintenance(logs: DailyLog[]): number | null {
  const recent = [...logs].sort((a, b) => b.log_date.localeCompare(a.log_date)).slice(0, 21);
  const kcal = recent.map((l) => l.calories).filter((v): v is number => typeof v === 'number' && v > 0);
  if (kcal.length < 7) return null;
  const weights = recent.map((l) => l.weight_lb).filter((v): v is number => typeof v === 'number');
  if (weights.length >= 2 && Math.max(...weights) - Math.min(...weights) > 3) return null;
  return round50(kcal.reduce((a, b) => a + b, 0) / kcal.length);
}

export function buildPlan(input: PlanInput): PersonalPlan {
  const w = input.weightLb;
  const water = w ? Math.round((w * 0.5 * 0.0296 + (input.sessionsPerWeek >= 5 ? 0.5 : 0.25)) * 4) / 4 : 3;
  const fiber = { min: 25, max: 35 };
  if (!w) {
    return { ready: false, weightLb: null, protein: FALLBACK_PROTEIN, calories: null, maintenance: null, fat: null, carbs: null, waterL: water, fiber, perMealProtein: null, proteinFloor: 140, bmi: null };
  }
  const protein = { min: round5(w * 0.9), max: round5(w * 1.0) };
  const measured = measuredMaintenance(input.logs);
  // Active estimate: ~15.5 kcal/lb at 4–6 sessions a week, 16.5 above. Replaced by his own number after 7 days.
  const factor = input.sessionsPerWeek >= 7 ? 16.5 : input.sessionsPerWeek >= 4 ? 15.5 : 14;
  const maint = measured ?? round50(w * factor);
  const calories =
    input.goal === 'cut' ? { min: maint - 500, max: maint - 300 } : input.goal === 'lean_gain' ? { min: maint + 150, max: maint + 300 } : { min: maint - 200, max: maint };
  const fat = { min: round5(w * 0.3), max: round5(w * 0.4) };
  const avgKcal = (calories.min + calories.max) / 2;
  const avgProtein = (protein.min + protein.max) / 2;
  const carbMid = Math.max(0, (avgKcal - avgProtein * 4 - ((fat.min + fat.max) / 2) * 9) / 4);
  const carbs = { min: round5(carbMid * 0.9), max: round5(carbMid * 1.1) };
  const bmi = input.heightIn ? Math.round(((w * 703) / (input.heightIn * input.heightIn)) * 10) / 10 : null;
  return {
    ready: true,
    weightLb: w,
    protein,
    calories,
    maintenance: { kcal: maint, source: measured ? 'measured' : 'estimate' },
    fat,
    carbs,
    waterL: water,
    fiber,
    perMealProtein: round5(avgProtein / 4),
    proteinFloor: round5(w * 0.8),
    bmi,
  };
}

/** Latest weigh-in from logs, falling back to the profile weight. */
export function currentWeight(logs: DailyLog[], profileWeight: number | null): number | null {
  const latest = [...logs].sort((a, b) => b.log_date.localeCompare(a.log_date)).find((l) => l.weight_lb !== null);
  return latest?.weight_lb ?? profileWeight;
}

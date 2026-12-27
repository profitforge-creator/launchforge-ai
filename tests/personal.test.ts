import { describe, expect, it } from 'vitest';
import { buildPlan, measuredMaintenance } from '@/lib/personal';
import { emptyDaily } from '@/lib/types';

const base = { heightIn: 73, goal: 'recomp' as const, sessionsPerWeek: 6, logs: [] };

describe('personal plan', () => {
  it('falls back to the pack targets with no weight', () => {
    const p = buildPlan({ ...base, weightLb: null });
    expect(p.ready).toBe(false);
    expect(p.protein).toEqual({ min: 160, max: 180 });
    expect(p.calories).toBeNull();
  });
  it('scales protein and water with weight', () => {
    const p = buildPlan({ ...base, weightLb: 174 });
    expect(p.protein).toEqual({ min: 155, max: 175 });
    expect(p.waterL).toBe(3.0);
    expect(p.maintenance).toEqual({ kcal: 2700, source: 'estimate' });
    expect(p.calories).toEqual({ min: 2500, max: 2700 });
    expect(p.bmi).toBe(23);
  });
  it('uses his measured maintenance after 7 steady days', () => {
    const logs = Array.from({ length: 7 }, (_, i) => ({ ...emptyDaily(`2027-01-0${i + 1}`), calories: 2900, weight_lb: 174 + (i % 2) }));
    expect(measuredMaintenance(logs)).toBe(2900);
    expect(buildPlan({ ...base, weightLb: 175, logs }).maintenance).toEqual({ kcal: 2900, source: 'measured' });
  });
  it('ignores intake while weight swings more than 3 lb', () => {
    const logs = Array.from({ length: 7 }, (_, i) => ({ ...emptyDaily(`2027-01-0${i + 1}`), calories: 2900, weight_lb: 170 + i }));
    expect(measuredMaintenance(logs)).toBeNull();
  });
  it('cut sits 300–500 under maintenance', () => {
    const p = buildPlan({ ...base, weightLb: 174, goal: 'cut' });
    expect(p.calories).toEqual({ min: 2200, max: 2400 });
  });
});

'use client';
import { useLife } from '@/lib/store';
import { lastNDays, weekStart } from '@/lib/dates';
import { EATING_OUT, EATING_OUT_PICKS, FOODS, LIMITS, MEALS } from '@/lib/plan';
import { useDerived } from '@/lib/useCampaign';
import { PlanCard } from './PlanCard';
import { series } from '@/lib/metrics';
import { Bars, Meter } from '@/components/charts/charts';
import { Panel, SectionHead, cx } from '@/components/ui/primitives';

export function FoodView() {
  const { today, logs, grocery, toggleFood, toggleGrocery, open } = useLife();
  const { plan } = useDerived();
  const target = plan.protein.min;
  const log = logs.find((l) => l.log_date === today);
  const eaten = new Set(log?.whole_foods ?? []);
  const checked = new Set(grocery?.week_start === weekStart(today) ? grocery.checked : []);
  const days14 = lastNDays(today, 14);
  const wholeCounts = days14.map((d) => {
    const l = logs.find((x) => x.log_date === d);
    return l && l.whole_foods.length > 0 ? l.whole_foods.length : null;
  });
  const protein = log?.protein_g ?? null;

  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">Body · fuel</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          Real food, <em>mostly.</em>
        </h1>
      </div>

      <PlanCard />

      <Panel className="p-5">
        <div className="flex items-end justify-between">
          <div>
            <span className="label">Protein today</span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className={`num text-[40px] leading-none ${protein === null ? 'text-faint' : ''}`}>{protein ?? '—'}</span>
              <span className="text-[13px] text-mute">/ {plan.protein.min}–{plan.protein.max}g</span>
            </div>
          </div>
          <button onClick={() => open('log')} className="press rounded-full bg-ink/[.06] px-3.5 py-2 text-[12.5px]">
            Log protein
          </button>
        </div>
        <div className="mt-4">
          <Meter value={protein} max={Math.max(200, plan.protein.max + 20)} tick={target} />
        </div>
        <div className="mt-5">
          <span className="label">Last 14 days</span>
          <div className="mt-2">
            <Bars values={series(logs, 'protein_g', days14)} target={target} height={70} highlightLast={false} />
          </div>
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Whole foods eaten today" right={<span className="num text-[12px] text-mute">{eaten.size} today</span>} />
        {FOODS.map((g) => (
          <div key={g.key} className="mb-3 last:mb-0">
            <span className="mb-1.5 block text-[11.5px] text-faint">{g.label}</span>
            <div className="flex flex-wrap gap-1.5">
              {g.items.map((i) => {
                const on = eaten.has(i.key);
                return (
                  <button key={i.key} onClick={() => void toggleFood(today, i.key)} aria-pressed={on} className={cx('press h-8 rounded-full px-3 text-[12.5px]', on ? 'ink' : 'bg-ink/[.05] text-ink')}>
                    {i.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="mt-4 border-t hair pt-4">
          <span className="label">Variety · 14 days</span>
          <div className="mt-2">
            <Bars values={wholeCounts} height={56} />
          </div>
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Daily template" />
        <ul className="divide-y divide-ink/[.06]">
          {MEALS.map((m) => (
            <li key={m.key} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-medium">{m.label}</span>
                <span className="num text-[11.5px] text-mute">{m.protein}</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-snug text-mute">{m.items}</p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Grocery list · this week" right={<span className="num text-[12px] text-mute">{checked.size} in cart</span>} />
        <div className="grid grid-cols-2 gap-x-3">
          {FOODS.flatMap((g) => g.items).map((i) => {
            const on = checked.has(i.key);
            return (
              <button key={i.key} onClick={() => void toggleGrocery(i.key)} aria-pressed={on} className="press flex items-center gap-2 py-1.5 text-left text-[13px]">
                <span className={cx('h-4 w-4 shrink-0 rounded-full border', on ? 'ink border-transparent' : 'border-ink/20')} />
                <span className={cx(on && 'text-faint line-through')}>{i.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11.5px] text-faint">Resets every Monday.</p>
      </Panel>

      <div className="grid grid-cols-2 gap-3">
        <Panel className="p-4">
          <span className="label">Limit</span>
          <ul className="mt-2 space-y-1">
            {LIMITS.map((l) => (
              <li key={l} className="text-[12.5px] leading-snug">{l}</li>
            ))}
          </ul>
        </Panel>
        <Panel className="p-4">
          <span className="label">Eating out</span>
          <p className="mt-2 font-serif text-[16px] italic leading-snug">{EATING_OUT}</p>
          <p className="mt-2 text-[11.5px] leading-snug text-mute">{EATING_OUT_PICKS}</p>
        </Panel>
      </div>

      <Panel className="p-4">
        <span className="label">Optional, no hype</span>
        <p className="mt-2 text-[12.5px] leading-relaxed text-mute">
          Whey is convenience only, food first. Creatine monohydrate 5g a day is well studied and optional; drink water with it. No fat burners, test boosters, steroids or SARMs.
        </p>
      </Panel>
    </div>
  );
}

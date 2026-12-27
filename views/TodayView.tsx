'use client';
import { useMemo } from 'react';
import { useLife } from '@/lib/store';
import { addDays, daysBetween, easternHour, lastNDays, longDate, shortDate, weekdayIndex } from '@/lib/dates';
import { DAILY_TARGETS, GATES, HABITS, MILLION_CURVE, SAT_DATE, SPLIT } from '@/lib/plan';
import { alerts, anyHabitTest, average, baseline, currentGate, funnel, habitTest, level, proteinTest, series, streak, totalXp } from '@/lib/metrics';
import { AreaLine, Meter, Ring, Sparkline } from '@/components/charts/charts';
import { Button, Panel, Pill, SectionHead, cx } from '@/components/ui/primitives';
import { ProjectsCard } from './ProjectsCard';

function greeting(): string {
  const h = easternHour();
  if (h < 5) return 'Late night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function fmt(v: number | null, decimals = 0): string {
  if (v === null) return '—';
  return v.toLocaleString('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: 0 });
}

export function TodayView({ name }: { name: string | null }) {
  const { today, logs, habits, reviews, journal, setTab } = useLife();
  const days14 = useMemo(() => lastNDays(today, 14), [today]);
  const base = baseline(logs, habits, today);
  const todayLog = logs.find((l) => l.log_date === today);
  const done = habits.find((h) => h.check_date === today)?.done ?? [];
  const xp = totalXp(habits, logs, reviews);
  const lvl = level(xp);
  const warn = alerts({ logs, habits, reviews, today, inWeekOne: base.inWeekOne });
  // Last night's journal holds today's top 3.
  const top3 = journal.find((j) => j.entry_date === addDays(today, -1))?.tomorrow_top3 ?? [];
  const split = SPLIT[weekdayIndex(today)]!;
  const satDays = daysBetween(today, SAT_DATE);

  const streaks = [
    { label: 'Lights out', n: streak(habitTest(habits, 'lights_out_1030'), today) },
    { label: 'Protein', n: streak(proteinTest(logs), today) },
    { label: 'Shipped', n: streak(anyHabitTest(habits, ['shipped', 'posted']), today) },
    { label: 'Chess', n: streak(habitTest(habits, 'chess'), today) },
    { label: 'Phone down', n: streak(habitTest(habits, 'phone_down_930'), today) },
  ];

  return (
    <div className="space-y-3">
      <div className="pb-2 pt-1">
        <p className="label">{longDate(today)}</p>
        <h1 className="mt-1 font-serif text-[44px] leading-[0.95] tracking-tight">
          {greeting()}
          {name ? (
            <>
              , <em>{name}</em>.
            </>
          ) : (
            '.'
          )}
        </h1>
      </div>

      <Panel ink className="overflow-hidden p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="label">{base.startedOn ? (base.inWeekOne ? `Week 1 · day ${base.dayNumber} of 7` : `Day ${base.dayNumber}`) : 'Week 1 starts today'}</span>
            <p className="mt-2 text-[15px] leading-snug text-white/85">
              {base.inWeekOne
                ? 'Measuring only. No targets judged until 7 honest days are in.'
                : 'Targets now come from your own week-1 numbers.'}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="num text-[12px] text-white/60">LVL {lvl.level}</span>
              <div className="h-1 flex-1 rounded-full bg-white/10">
                <div className="h-full rounded-full bg-white" style={{ width: `${lvl.pct * 100}%` }} />
              </div>
              <span className="num text-[12px] text-white/60">{lvl.into}/1000</span>
            </div>
          </div>
          <Ring pct={done.length / HABITS.length} dark size={92}>
            <div className="text-center">
              <div className="num text-[22px] leading-none">{done.length}</div>
              <div className="mt-1 text-[10px] text-white/55">of {HABITS.length}</div>
            </div>
          </Ring>
        </div>
        <div className="mt-5 flex gap-2">
          <Button className="flex-1 !bg-white !bg-none !text-black" onClick={() => setTab('log')}>
            {todayLog ? 'Update today’s log' : 'Log today · under 2 min'}
          </Button>
          <Button variant="soft" className="!bg-white/10 !text-white" onClick={() => setTab('habits')}>
            Habits
          </Button>
        </div>
      </Panel>

      <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1">
        {DAILY_TARGETS.map((t) => {
          const v = todayLog?.[t.key] ?? null;
          const avg = average(logs.filter((l) => days14.includes(l.log_date)), t.key);
          return (
            <div key={t.key} className="panel w-[150px] shrink-0 snap-start p-3.5">
              <span className="label">{t.label}</span>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className={cx('num text-[24px] leading-none', v === null && 'text-faint')}>{fmt(typeof v === 'number' ? v : null, t.unit === 'h' || t.unit === 'L' ? 1 : 0)}</span>
                <span className="text-[11px] text-faint">{t.unit}</span>
              </div>
              <div className="mt-2">
                <Sparkline values={series(logs, t.key, days14)} />
              </div>
              <span className="num mt-1 block text-[10.5px] text-faint">
                {base.inWeekOne ? 'baseline' : t.min ? `goal ${t.min.toLocaleString()}${t.max ? `–${t.max.toLocaleString()}` : '+'}` : 'lower wins'}
                {avg !== null && ` · avg ${fmt(avg, 1)}`}
              </span>
            </div>
          );
        })}
      </div>

      {warn.length > 0 && (
        <Panel className="p-4">
          <ul className="space-y-2">
            {warn.map((a) => (
              <li key={a.key} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
                <span className={cx('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', a.tone === 'warn' ? 'bg-down' : 'bg-neuron')} />
                {a.text}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Panel className="p-4">
          <span className="label">Today · {split.day}</span>
          <p className="mt-2 text-[13.5px] font-medium leading-snug">{split.training}</p>
          <p className="mt-1.5 text-[12.5px] leading-snug text-mute">{split.focus}</p>
        </Panel>
        <Panel className="p-4">
          <span className="label">Top 3</span>
          {top3.length > 0 ? (
            <ol className="mt-2 space-y-1">
              {top3.map((t, i) => (
                <li key={i} className="text-[13px] leading-snug">
                  <span className="num mr-1.5 text-faint">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          ) : (
            <button onClick={() => setTab('log')} className="press mt-2 text-left text-[12.5px] leading-snug text-mute">
              Write tonight’s top 3 for tomorrow in the journal →
            </button>
          )}
        </Panel>
      </div>

      <ProjectsCard />

      <Panel className="p-5">
        <SectionHead label="Detox · screen time" right={<span className="num text-[11px] text-faint">14 days</span>} />
        <AreaLine values={series(logs, 'screen_hrs', days14)} labels={[shortDate(days14[0]!), 'today']} />
        <div className="mt-4 grid grid-cols-5 gap-2">
          {streaks.map((s) => (
            <div key={s.label} className="text-center">
              <div className="num text-[20px] leading-none">{s.n}</div>
              <div className="mt-1 text-[10px] leading-tight text-mute">{s.label}</div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Sleep" right={<span className="num text-[11px] text-faint">goal band 7.5–8.5h</span>} />
        <AreaLine values={series(logs, 'sleep_hrs', days14)} band={base.inWeekOne ? undefined : [7.5, 8.5]} labels={[shortDate(days14[0]!), 'today']} />
      </Panel>

      <MoneyCard />

      <Panel className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="label">SAT · Mar 6</span>
            <p className="mt-1 text-[13px] text-mute">Register by Feb 19</p>
          </div>
          <div className="text-right">
            <span className="num text-[30px] leading-none">{Math.max(0, satDays)}</span>
            <span className="ml-1 text-[12px] text-faint">days</span>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function MoneyCard() {
  const { reviews } = useLife();
  const gate = currentGate(reviews);
  const latest = [...reviews].sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
  const { steps, zeroStep } = funnel(latest);
  const mrr = latest?.mrr ?? null;
  const maxFunnel = Math.max(1, ...steps.map((s) => s.value ?? 0));
  return (
    <Panel className="p-5">
      <SectionHead label="Money gates" right={<Pill tone="ink">Gate {gate}</Pill>} />
      <ol className="space-y-2">
        {GATES.map((g) => (
          <li key={g.n} className="flex items-center gap-3">
            <span className={cx('num grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px]', g.n < gate ? 'ink' : g.n === gate ? 'border border-black/70' : 'bg-black/[.05] text-faint')}>{g.n}</span>
            <span className={cx('text-[13.5px]', g.n > gate && 'text-faint', g.n === gate && 'font-medium')}>{g.label}</span>
          </li>
        ))}
      </ol>

      <div className="mt-5 border-t hair pt-4">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="label">$1M curve · monthly</span>
          <span className="num text-[12px] text-mute">MRR {mrr === null ? '—' : `$${mrr.toLocaleString()}`}</span>
        </div>
        <div className="space-y-1.5">
          {MILLION_CURVE.map((m, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="num w-7 text-[10.5px] text-faint">M{i + 1}</span>
              <div className="flex-1">
                <Meter value={mrr} max={m} />
              </div>
              <span className="num w-14 text-right text-[10.5px] text-mute">${(m / 1000).toFixed(0)}k</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t hair pt-4">
        <span className="label">Funnel · last weekly review</span>
        {latest ? (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {steps.map((s) => (
              <div key={s.key}>
                <div className="flex h-16 items-end">
                  <div className={cx('w-full rounded-md', s.key === zeroStep?.key ? 'bg-down/80' : 'ink')} style={{ height: `${Math.max(4, ((s.value ?? 0) / maxFunnel) * 100)}%` }} />
                </div>
                <div className="num mt-1 text-[13px]">{s.value === null ? '—' : s.value.toLocaleString()}</div>
                <div className="text-[10px] text-mute">{s.label}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12.5px] text-mute">Fill in your first Sunday review to see views → signups → paying.</p>
        )}
      </div>
    </Panel>
  );
}

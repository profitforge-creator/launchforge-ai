'use client';
import { useMemo } from 'react';
import { useLife } from '@/lib/store';
import { addDays, daysBetween, easternHour, lastNDays, longDate, shortDate, weekdayIndex } from '@/lib/dates';
import { DAILY_TARGETS, HABITS, SAT_DATE, SPLIT } from '@/lib/plan';
import { alerts, anyHabitTest, average, baseline, habitTest, proteinTest, series, streak, totalXp } from '@/lib/metrics';
import { useDerived } from '@/lib/useCampaign';
import { TRACKS, missionDone } from '@/lib/campaign';
import { AreaLine, Ring, Sparkline } from '@/components/charts/charts';
import { Button, Panel, SectionHead, cx } from '@/components/ui/primitives';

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
  const { today, logs, habits, reviews, journal, projects, checks, setTab, open, toggleMission } = useLife();
  const { plan, campaign } = useDerived();
  const days14 = useMemo(() => lastNDays(today, 14), [today]);
  const base = baseline(logs, habits, today);
  const todayLog = logs.find((l) => l.log_date === today);
  const done = habits.find((h) => h.check_date === today)?.done ?? [];
  const xp = totalXp(habits, logs, reviews) + campaign.missionXp;
  const cur = campaign.current;
  const data = { logs, habits, reviews, projects, checks: new Set(checks), proteinFloor: plan.proteinFloor };
  const openMissions = cur.level.missions.filter((m) => !missionDone(m, data)).slice(0, 3);
  const warn = alerts({ logs, habits, reviews, today, inWeekOne: base.inWeekOne, proteinFloor: plan.proteinFloor });
  // Last night's journal holds today's top 3.
  const top3 = journal.find((j) => j.entry_date === addDays(today, -1))?.tomorrow_top3 ?? [];
  const split = SPLIT[weekdayIndex(today)]!;
  const satDays = daysBetween(today, SAT_DATE);

  const streaks = [
    { label: 'Lights out', n: streak(habitTest(habits, 'lights_out_1030'), today) },
    { label: 'Protein', n: streak(proteinTest(logs, plan.protein.min), today) },
    { label: 'Shipped', n: streak(anyHabitTest(habits, ['shipped', 'posted']), today) },
    { label: 'Chess', n: streak(habitTest(habits, 'chess'), today) },
    { label: 'Phone down', n: streak(habitTest(habits, 'phone_down_930'), today) },
  ];

  return (
    <div className="space-y-3">
      <div className="pb-2 pt-1">
        <p className="dossier text-mute">{longDate(today)}</p>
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
            <span className="dossier text-white/50">
              Level {String(cur.level.n).padStart(2, '0')} · {cur.level.codename}
            </span>
            <p className="mt-1 font-serif text-[30px] leading-none">{cur.level.name}</p>
            <p className="mt-2 text-[13px] leading-snug text-white/70">
              {base.startedOn ? (base.inWeekOne ? `Week 1 · day ${base.dayNumber} of 7. Measuring only.` : `Day ${base.dayNumber}. Targets come from your own numbers.`) : 'Week 1 starts with your first log. Measuring only.'}
            </p>
            <p className="num mt-3 text-[11px] text-white/45">{xp.toLocaleString()} XP · {cur.done}/{cur.level.required} missions</p>
          </div>
          <Ring pct={done.length / HABITS.length} dark size={88}>
            <div className="text-center">
              <div className="num text-[22px] leading-none">{done.length}</div>
              <div className="mt-1 text-[9.5px] text-white/50">of {HABITS.length} habits</div>
            </div>
          </Ring>
        </div>
        <div className="mt-5 flex gap-2">
          <Button className="flex-1 !bg-white !bg-none !text-black" onClick={() => open('log')}>
            {todayLog ? 'Update today’s log' : 'Log today · under 2 min'}
          </Button>
          <Button variant="soft" className="!bg-white/10 !text-white" onClick={() => open('habits')}>
            Habits
          </Button>
        </div>
      </Panel>

      {!plan.ready && (
        <Panel className="p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13.5px] leading-snug">Weigh in once and your protein, calories and water are set from your weight.</p>
            <Button variant="ghost" className="shrink-0" onClick={() => setTab('body')}>
              Weigh in
            </Button>
          </div>
        </Panel>
      )}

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
            <button onClick={() => open('log')} className="press mt-2 text-left text-[12.5px] leading-snug text-mute">
              Write tonight’s top 3 for tomorrow in the journal →
            </button>
          )}
        </Panel>
      </div>

      <Panel className="p-5">
        <SectionHead
          label={`Next missions · level ${cur.level.n}`}
          right={
            <button className="press text-[12.5px] font-medium" onClick={() => setTab('levels')}>
              All levels →
            </button>
          }
        />
        {openMissions.length === 0 ? (
          <p className="text-[13px] text-mute">Every mission on this level is done. The next level opens once it clears.</p>
        ) : (
          <ul className="divide-y divide-ink/[.07]">
            {openMissions.map((m) => {
              const pr = m.measure?.(data);
              return (
                <li key={m.key} className="flex items-center gap-3 py-2.5">
                  <span className="dossier shrink-0 rounded-md border hair px-1.5 py-0.5 text-mute">{TRACKS[m.track].code}</span>
                  <span className="min-w-0 flex-1 text-[13.5px] leading-snug">{m.title}</span>
                  {pr ? (
                    <span className="num text-[11px] text-mute">
                      {pr.value.toLocaleString()}/{pr.target.toLocaleString()}
                    </span>
                  ) : (
                    <button onClick={() => void toggleMission(m.key)} className="press rounded-full border hair px-2.5 py-1 text-[11.5px]">
                      Done
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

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

'use client';
import { useMemo, useState } from 'react';
import { useLife } from '@/lib/store';
import { addDays, lastNDays, shortDate } from '@/lib/dates';
import { HABITS, HABIT_GROUPS } from '@/lib/plan';
import { completion, habitTest, streak } from '@/lib/metrics';
import { Heatmap, Ring } from '@/components/charts/charts';
import { Check, Panel, SectionHead, cx } from '@/components/ui/primitives';

export function HabitsView() {
  const { today, habits, toggleHabit } = useLife();
  const [day, setDay] = useState(today);
  const week = useMemo(() => lastNDays(today, 7), [today]);
  const done = habits.find((h) => h.check_date === day)?.done ?? [];
  const byDay = useMemo(() => new Map(habits.map((h) => [h.check_date, h.done.length])), [habits]);
  const heatDays = useMemo(() => {
    // 8 full weeks ending this Sunday, Monday-first columns.
    const end = addDays(today, 6 - ((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7));
    return lastNDays(end, 56);
  }, [today]);

  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">Little habits</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          Every day, <em>small.</em>
        </h1>
      </div>

      <div className="flex justify-between gap-1">
        {week.map((d) => {
          const n = byDay.get(d) ?? 0;
          const on = d === day;
          return (
            <button key={d} onClick={() => setDay(d)} className={cx('press flex flex-1 flex-col items-center gap-1 rounded-2xl py-2', on && 'bg-surface shadow-[0_6px_18px_-10px_rgba(0,0,0,.35)]')}>
              <span className="text-[10px] uppercase tracking-wider text-mute">{new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' })}</span>
              <Ring pct={n / HABITS.length} size={34} stroke={4}>
                <span className="num text-[11px]">{Number(d.slice(8))}</span>
              </Ring>
            </button>
          );
        })}
      </div>

      {HABIT_GROUPS.map((g) => {
        const list = HABITS.filter((h) => h.group === g.key);
        const n = list.filter((h) => done.includes(h.key)).length;
        return (
          <Panel key={g.key} ink={g.key === 'detox'} className="px-5 py-4">
            <div className="mb-1 flex items-center justify-between">
              <span className="label">
                {g.label} · {g.time}
              </span>
              <span className={cx('num text-[12px]', g.key === 'detox' ? 'text-white/60' : 'text-mute')}>
                {n}/{list.length}
              </span>
            </div>
            {list.map((h) => (
              <div key={h.key} className={g.key === 'detox' ? '[&_.text-faint]:text-white/40 [&_.text-mute]:text-white/50' : undefined}>
                <Check
                  on={done.includes(h.key)}
                  onToggle={() => void toggleHabit(day, h.key)}
                  label={h.label}
                  sub={`+${h.xp} XP · ${streak(habitTest(habits, h.key), today)} day streak`}
                />
              </div>
            ))}
          </Panel>
        );
      })}

      <Panel className="p-5">
        <SectionHead label="8 weeks" right={<span className="num text-[11px] text-faint">{shortDate(heatDays[0]!)} – now</span>} />
        <Heatmap days={heatDays} value={(d) => (d > today ? 0 : (byDay.get(d) ?? 0) / HABITS.length)} />
        <div className="mt-4 grid grid-cols-3 gap-3 border-t hair pt-4">
          {HABIT_GROUPS.slice(0, 3).concat(HABIT_GROUPS.slice(3)).map((g) => (
            <div key={g.key}>
              <div className="num text-[18px]">{Math.round(completion(habits, HABITS.filter((h) => h.group === g.key).map((h) => h.key), today, 14) * 100)}%</div>
              <div className="text-[10.5px] text-mute">{g.label} · 14d</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

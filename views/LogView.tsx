'use client';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useLife } from '@/lib/store';
import { addDays, shortDate, weekStart, weekdayIndex } from '@/lib/dates';
import { emptyDaily, emptyJournal, emptyWeekly, type DailyLog, type JournalEntry, type WeeklyReview } from '@/lib/types';
import { Button, Panel, SectionHead, Segmented, cx } from '@/components/ui/primitives';
import { Scale, Stepper, TextField, Toggle } from '@/components/ui/fields';

type Mode = 'daily' | 'weekly' | 'journal';

export function LogView() {
  const { today } = useLife();
  const [mode, setMode] = useState<Mode>(() => (weekdayIndex(today) === 6 ? 'weekly' : 'daily'));
  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">Evening log</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          Two minutes, <em>honest.</em>
        </h1>
      </div>
      <Segmented value={mode} onChange={setMode} options={[{ value: 'daily', label: 'Daily' }, { value: 'journal', label: 'Journal' }, { value: 'weekly', label: 'Sunday review' }]} />
      {mode === 'daily' && <DailyForm />}
      {mode === 'journal' && <JournalForm />}
      {mode === 'weekly' && <WeeklyForm />}
    </div>
  );
}

function DayPicker({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  const { today } = useLife();
  const opts = [today, addDays(today, -1), addDays(today, -2)];
  return (
    <div className="flex gap-2">
      {opts.map((d, i) => (
        <button key={d} onClick={() => setDay(d)} className={cx('press h-8 rounded-full px-3.5 text-[12.5px] font-medium', d === day ? 'ink' : 'bg-ink/[.05] text-mute')}>
          {i === 0 ? 'Today' : i === 1 ? 'Yesterday' : shortDate(d)}
        </button>
      ))}
    </div>
  );
}

const TRAINING = ['Legs + speed', 'Upper', 'Power + tempo', 'Track', 'Rest / walk', 'Fight class'];

function DailyForm() {
  const { today, logs, habits, saveDaily, toggleHabit } = useLife();
  const [day, setDay] = useState(today);
  const existing = useMemo(() => logs.find((l) => l.log_date === day), [logs, day]);
  const [f, setF] = useState<DailyLog>(existing ?? emptyDaily(day));
  const [busy, setBusy] = useState(false);
  useEffect(() => setF(existing ?? emptyDaily(day)), [existing, day]);

  // Last weigh-in, so the weight stepper starts there instead of at the minimum.
  const lastWeight = [...logs].reverse().find((l) => l.weight_lb !== null && l.log_date < day)?.weight_lb ?? undefined;
  const set = <K extends keyof DailyLog>(k: K) => (v: DailyLog[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    const ok = await saveDaily({ ...f, log_date: day });
    if (ok) {
      const done = habits.find((h) => h.check_date === day)?.done ?? [];
      if (!done.includes('logged_stats')) await toggleHabit(day, 'logged_stats');
      toast.success(existing ? 'Log updated' : 'Logged. +10 XP');
    }
    setBusy(false);
  }

  return (
    <>
      <DayPicker day={day} setDay={setDay} />
      <Panel className="p-5">
        <SectionHead label="Sleep + body" />
        <Stepper label="Sleep" unit="h" value={f.sleep_hrs} onChange={set('sleep_hrs')} step={0.25} max={24} decimals={2} start={8} />
        <div className="flex items-center justify-between py-2">
          <span className="text-[14px]">Wake time</span>
          <input type="time" value={f.wake_time?.slice(0, 5) ?? ''} onChange={(e) => set('wake_time')(e.target.value || null)} className="num h-9 rounded-full border hair bg-surface px-3 text-[14px] outline-none" aria-label="Wake time" />
        </div>
        <Stepper label="Weight (3× a week)" unit="lb" value={f.weight_lb} onChange={set('weight_lb')} step={0.2} min={50} max={500} decimals={1} start={lastWeight} />
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Fuel" />
        <Stepper label="Protein" unit="g" value={f.protein_g} onChange={set('protein_g')} step={10} max={1000} />
        <Stepper label="Calories (approx)" unit="kcal" value={f.calories} onChange={set('calories')} step={100} max={15000} />
        <Stepper label="Water" unit="L" value={f.water_l} onChange={set('water_l')} step={0.25} max={20} decimals={2} />
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Move" />
        <div className="no-scrollbar -mx-1 mb-1 flex gap-1.5 overflow-x-auto px-1 py-1">
          {TRAINING.map((t) => (
            <button key={t} onClick={() => set('training_type')(f.training_type === t ? null : t)} className={cx('press h-8 shrink-0 rounded-full px-3 text-[12.5px]', f.training_type === t ? 'ink' : 'bg-ink/[.05] text-mute')}>
              {t}
            </button>
          ))}
        </div>
        <Stepper label="Effort (RPE)" value={f.training_rpe} onChange={set('training_rpe')} min={1} max={10} start={7} />
        <Stepper label="Steps" value={f.steps} onChange={set('steps')} step={500} max={200000} />
        <Stepper label="Fight micro" unit="min" value={f.fight_micro_min} onChange={set('fight_micro_min')} step={5} max={600} />
        <Stepper label="Morning sunlight" unit="min" value={f.sunlight_min} onChange={set('sunlight_min')} step={2} max={600} />
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Build" />
        <Stepper label="Deep work, phone away" unit="h" value={f.deep_work_hrs} onChange={set('deep_work_hrs')} step={0.5} max={24} decimals={1} />
        <Stepper label="Posts / ads shipped" value={f.posts_shipped} onChange={set('posts_shipped')} max={200} />
        <Stepper label="User conversations" value={f.user_convos} onChange={set('user_convos')} max={500} />
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Mind" />
        <Stepper label="Chess" unit="min" value={f.chess_min} onChange={set('chess_min')} step={5} max={1440} />
        <Stepper label="Puzzles solved" value={f.puzzles_correct} onChange={set('puzzles_correct')} max={10000} />
        <Stepper label="Puzzles tried" value={f.puzzles_attempted} onChange={set('puzzles_attempted')} max={10000} />
        <Stepper label="Reading" unit="min" value={f.reading_min} onChange={set('reading_min')} step={5} max={1440} />
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Detox" />
        <Stepper label="Screen time" unit="h" value={f.screen_hrs} onChange={set('screen_hrs')} step={0.25} max={24} decimals={2} />
        <p className="pb-1 text-[11.5px] text-faint">From iPhone Settings → Screen Time.</p>
        <Toggle label="Skincare AM + SPF" value={f.skincare_am} onChange={set('skincare_am')} />
        <Toggle label="Skincare PM" value={f.skincare_pm} onChange={set('skincare_pm')} />
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Check-in" />
        <Scale label="Mood" value={f.mood} onChange={set('mood')} />
        <Scale label="Energy" value={f.energy} onChange={set('energy')} />
        <Scale label="Top 3 done" value={f.top3_done} onChange={set('top3_done')} max={3} />
        <TextField label="Notes" value={f.notes} onChange={(v) => set('notes')(v || null)} multiline max={4000} placeholder="Anything worth remembering" />
      </Panel>

      <SaveBar busy={busy} onSave={save} label={existing ? 'Update log' : 'Save log'} />
    </>
  );
}

function JournalForm() {
  const { today, journal, saveJournal } = useLife();
  const existing = journal.find((j) => j.entry_date === today);
  const [f, setF] = useState<JournalEntry>(existing ?? emptyJournal(today));
  const [busy, setBusy] = useState(false);
  useEffect(() => setF(existing ?? emptyJournal(today)), [existing, today]);
  const top = [0, 1, 2].map((i) => f.tomorrow_top3[i] ?? '');
  const labels = ['Business', 'Body', 'School / mind'];
  return (
    <>
      <Panel className="p-5">
        <SectionHead label={`Journal · ${shortDate(today)}`} />
        <TextField label="What I shipped" value={f.shipped} onChange={(v) => setF({ ...f, shipped: v })} multiline max={1000} />
        <TextField label="What I learned" value={f.learned} onChange={(v) => setF({ ...f, learned: v })} multiline max={1000} />
        <TextField label="Chess lesson (one line)" value={f.chess_lesson} onChange={(v) => setF({ ...f, chess_lesson: v })} max={500} />
        <TextField label="Book idea of the day" value={f.book_idea} onChange={(v) => setF({ ...f, book_idea: v })} max={500} />
      </Panel>
      <Panel className="p-5">
        <SectionHead label="Tomorrow’s top 3" />
        {top.map((t, i) => (
          <TextField
            key={i}
            label={`${i + 1} · ${labels[i]}`}
            value={t}
            max={140}
            onChange={(v) => {
              const next = [...top];
              next[i] = v;
              setF({ ...f, tomorrow_top3: next });
            }}
          />
        ))}
      </Panel>
      <SaveBar
        busy={busy}
        label="Save journal"
        onSave={async () => {
          setBusy(true);
          if (await saveJournal({ ...f, entry_date: today })) toast.success('Journal saved');
          setBusy(false);
        }}
      />
    </>
  );
}

type NumKey = { [K in keyof WeeklyReview]: WeeklyReview[K] extends number | null ? K : never }[keyof WeeklyReview];

const WEEKLY_GROUPS: { label: string; fields: { key: NumKey; label: string; unit?: string; step?: number; decimals?: number }[] }[] = [
  { label: 'Business', fields: [
    { key: 'revenue', label: 'Revenue this week', unit: '$', step: 10, decimals: 2 }, { key: 'mrr', label: 'MRR', unit: '$', step: 10, decimals: 2 },
    { key: 'views', label: 'Views', step: 1000 }, { key: 'signups', label: 'Signups' }, { key: 'activated', label: 'Activated' },
    { key: 'paying_users', label: 'Paying users' }, { key: 'churn', label: 'Churned' }, { key: 'ad_spend', label: 'Ad spend', unit: '$', step: 5, decimals: 2 },
  ] },
  { label: 'Game', fields: [
    { key: 'game_ccu_peak', label: 'CCU peak' }, { key: 'game_ccu_avg', label: 'CCU avg' }, { key: 'session_len_min', label: 'Avg session', unit: 'min', decimals: 1 },
    { key: 'd1_retention_pct', label: 'D1 retention', unit: '%', decimals: 1 }, { key: 'robux_earned', label: 'Robux earned', step: 100 },
  ] },
  { label: 'Body', fields: [
    { key: 'avg_weight', label: 'Avg weight (3+ mornings)', unit: 'lb', step: 0.2, decimals: 1 }, { key: 'waist_in', label: 'Waist at navel', unit: 'in', step: 0.25, decimals: 2 },
    { key: 'pullup_reps', label: 'Pull-up max' }, { key: 'fight_classes', label: 'Fight classes' },
  ] },
  { label: 'Mind', fields: [
    { key: 'chess_elo', label: 'Chess Elo', step: 10 }, { key: 'puzzle_rating', label: 'Puzzle rating', step: 10 }, { key: 'puzzle_accuracy', label: 'Puzzle accuracy', unit: '%', decimals: 1 },
    { key: 'sat_score', label: 'SAT practice', step: 10 }, { key: 'pages_read', label: 'Pages read', step: 10 }, { key: 'missing_work', label: 'Missing assignments' },
  ] },
  { label: 'Community', fields: [
    { key: 'community_members', label: 'Discord members', step: 5 }, { key: 'community_active', label: 'Active this week', step: 5 },
  ] },
  { label: 'Life', fields: [
    { key: 'money_in', label: 'Money in', unit: '$', step: 10, decimals: 2 }, { key: 'money_out', label: 'Money out', unit: '$', step: 10, decimals: 2 },
  ] },
];

function WeeklyForm() {
  const { today, reviews, saveWeekly } = useLife();
  const wk = weekStart(today);
  const existing = reviews.find((r) => r.week_start === wk);
  const [f, setF] = useState<WeeklyReview>(existing ?? emptyWeekly(wk));
  const [busy, setBusy] = useState(false);
  useEffect(() => setF(existing ?? emptyWeekly(wk)), [existing, wk]);
  return (
    <>
      <p className="px-1 text-[12.5px] text-mute">Week of {shortDate(wk)}. Photos and waist on Sunday morning, same light and pose.</p>
      {WEEKLY_GROUPS.map((g) => (
        <Panel key={g.label} className="p-5">
          <SectionHead label={g.label} />
          {g.fields.map((fd) => (
            <Stepper
              key={fd.key}
              label={fd.label}
              unit={fd.unit}
              step={fd.step ?? 1}
              decimals={fd.decimals ?? 0}
              max={fd.key === 'sat_score' ? 1600 : 1e10}
              value={f[fd.key]}
              onChange={(v) => setF({ ...f, [fd.key]: v })}
            />
          ))}
          {g.label === 'Mind' && <TextField label="SAT miss types" value={f.sat_miss_types} onChange={(v) => setF({ ...f, sat_miss_types: v })} max={500} />}
          {g.label === 'Body' && <TextField label="400m / tempo time" value={f.run_time} onChange={(v) => setF({ ...f, run_time: v })} max={20} placeholder="e.g. 58.4" />}
        </Panel>
      ))}
      <Panel className="p-5">
        <SectionHead label="One page" />
        <TextField label="What worked" value={f.what_worked} onChange={(v) => setF({ ...f, what_worked: v })} multiline max={2000} />
        <TextField label="What died" value={f.what_died} onChange={(v) => setF({ ...f, what_died: v })} multiline max={2000} />
        <TextField label="Next bet" value={f.next_bet} onChange={(v) => setF({ ...f, next_bet: v })} multiline max={2000} />
      </Panel>
      <SaveBar
        busy={busy}
        label={existing ? 'Update review' : 'Save review · +100 XP'}
        onSave={async () => {
          setBusy(true);
          if (await saveWeekly({ ...f, week_start: wk })) toast.success('Weekly review saved');
          setBusy(false);
        }}
      />
    </>
  );
}

function SaveBar({ busy, onSave, label }: { busy: boolean; onSave: () => void; label: string }) {
  return (
    <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+82px)] z-30 pt-1">
      <Button disabled={busy} onClick={onSave} className="!h-12 w-full">
        {busy ? 'Saving…' : label}
      </Button>
    </div>
  );
}

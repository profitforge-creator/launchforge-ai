'use client';
import { useLife } from '@/lib/store';
import { useDerived } from '@/lib/useCampaign';
import { daysBetween, weekdayIndex } from '@/lib/dates';
import { GATES, MILLION_CURVE, SAT_DATE, SAT_REGISTER_BY, SPLIT } from '@/lib/plan';
import { currentGate, funnel } from '@/lib/metrics';
import { missionDone, type Track } from '@/lib/campaign';
import type { ProjectTrack, WeeklyReview } from '@/lib/types';
import { Meter } from '@/components/charts/charts';
import { Panel, Pill, cx } from '@/components/ui/primitives';
import { ProjectsCard } from './ProjectsCard';

type Kpi = { label: string; value: string };

const money = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `$${v.toLocaleString('en-US', { maximumFractionDigits: 0 })}`);
const count = (v: number | null | undefined) => (v === null || v === undefined ? '—' : v.toLocaleString('en-US'));

export function OpsView() {
  const { reviews, today, logs } = useLife();
  const { plan } = useDerived();
  const latest: WeeklyReview | undefined = [...reviews].sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
  const split = SPLIT[weekdayIndex(today)]!;
  const waist = latest?.waist_in ?? null;

  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">Operations · all fronts</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          Everything, <em>laid out.</em>
        </h1>
        <p className="mt-2 text-[12.5px] text-mute">Numbers come from your Sunday review{latest ? '' : ' (none yet)'}.</p>
      </div>

      <Front
        code="DM" title="DevMint" sub="Ads first, then payments" track="devmint" projects={['business', 'app']}
        kpis={[{ label: 'MRR', value: money(latest?.mrr) }, { label: 'Paying', value: count(latest?.paying_users) }, { label: 'Signups', value: count(latest?.signups) }, { label: 'Views', value: count(latest?.views) }]}
      >
        <Money />
      </Front>

      <Front
        code="RB" title="Roblox studio" sub="Survive Your Anime and the new-game track stay separate" track="game" projects={['game']}
        kpis={[{ label: 'CCU peak', value: count(latest?.game_ccu_peak) }, { label: 'D1', value: latest?.d1_retention_pct != null ? `${latest.d1_retention_pct}%` : '—' }, { label: 'Robux / wk', value: count(latest?.robux_earned) }, { label: 'Session', value: latest?.session_len_min != null ? `${latest.session_len_min}m` : '—' }]}
      />

      <Front
        code="CM" title="Community" sub="Your Discord" track="community" projects={['community']}
        kpis={[{ label: 'Members', value: count(latest?.community_members) }, { label: 'Active / wk', value: count(latest?.community_active) }]}
      />

      <Front
        code="BD" title="Health" sub={`Today: ${split.training}`} track="body"
        kpis={[
          { label: 'Weight', value: plan.weightLb ? `${plan.weightLb} lb` : '—' },
          { label: 'Waist', value: waist ? `${waist}"` : '—' },
          { label: 'Protein', value: `${plan.protein.min}–${plan.protein.max}g` },
          { label: 'Calories', value: plan.calories ? `${plan.calories.min.toLocaleString()}–${plan.calories.max.toLocaleString()}` : 'weigh in' },
        ]}
      >
        <p className="mt-3 text-[12px] text-mute">
          Fight classes logged: <span className="num text-ink">{reviews.reduce((a, r) => a + (r.fight_classes ?? 0), 0)}</span> · Weigh-ins: <span className="num text-ink">{logs.filter((l) => l.weight_lb !== null).length}</span>
        </p>
      </Front>

      <Front
        code="MN" title="Mind + school" sub="SAT Mar 6 · register by Feb 19" track="mind"
        kpis={[
          { label: 'SAT in', value: `${Math.max(0, daysBetween(today, SAT_DATE))}d` },
          { label: 'Register', value: daysBetween(today, SAT_REGISTER_BY) >= 0 ? `${daysBetween(today, SAT_REGISTER_BY)}d` : 'closed' },
          { label: 'Elo', value: count(latest?.chess_elo) },
          { label: 'Missing work', value: count(latest?.missing_work) },
        ]}
      />
    </div>
  );
}

function Front({ code, title, sub, track, projects, kpis, children }: { code: string; title: string; sub: string; track: Track; projects?: ProjectTrack[]; kpis: Kpi[]; children?: React.ReactNode }) {
  const { logs, habits, reviews, projects: all, checks, toggleMission } = useLife();
  const { campaign, plan } = useDerived();
  const data = { logs, habits, reviews, projects: all, checks: new Set(checks), proteinFloor: plan.proteinFloor };
  const missions = campaign.current.level.missions.filter((m) => m.track === track);
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="dossier text-faint">{code} · front</span>
          <h2 className="mt-1 font-serif text-[28px] leading-none">{title}</h2>
          <p className="mt-1.5 text-[12px] leading-snug text-mute">{sub}</p>
        </div>
      </div>
      <div className={cx('mt-4 grid gap-2', kpis.length > 2 ? 'grid-cols-4' : 'grid-cols-2')}>
        {kpis.map((k) => (
          <div key={k.label} className="min-w-0 rounded-xl bg-ink/[.035] px-2.5 py-2">
            <div className={cx('num truncate text-[15px] leading-tight', k.value === '—' && 'text-faint')}>{k.value}</div>
            <div className="mt-0.5 truncate text-[10px] text-mute">{k.label}</div>
          </div>
        ))}
      </div>
      {children}
      {missions.length > 0 && (
        <div className="mt-4 border-t hair pt-3">
          <span className="label">Level {campaign.current.level.n} missions</span>
          <ul className="mt-1.5">
            {missions.map((m) => {
              const done = missionDone(m, data);
              const pr = m.measure?.(data);
              return (
                <li key={m.key} className="flex items-center gap-2.5 py-1.5">
                  <button
                    disabled={!!m.measure}
                    onClick={() => void toggleMission(m.key)}
                    aria-pressed={done}
                    aria-label={m.title}
                    className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px]', done ? 'border-[rgb(var(--gold))] gold' : 'border-ink/20')}
                  >
                    {done ? '✓' : ''}
                  </button>
                  <span className={cx('flex-1 text-[13px]', done && 'text-mute line-through decoration-ink/20')}>{m.title}</span>
                  {pr && <span className="num text-[10.5px] text-faint">{pr.value.toLocaleString()}/{pr.target.toLocaleString()}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {projects && <ProjectsCard tracks={projects} label="Projects" bare />}
    </Panel>
  );
}

function Money() {
  const { reviews } = useLife();
  const gate = currentGate(reviews);
  const latest = [...reviews].sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
  const { steps, zeroStep } = funnel(latest);
  const mrr = latest?.mrr ?? null;
  return (
    <div className="mt-4 border-t hair pt-3">
      <div className="flex items-center justify-between">
        <span className="label">Money gates</span>
        <Pill tone="ink">Gate {gate} of 5</Pill>
      </div>
      <p className="mt-2 text-[13px]">{GATES[gate - 1]!.label}</p>
      <div className="mt-3 space-y-1.5">
        {MILLION_CURVE.map((m, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="num w-7 text-[10px] text-faint">M{i + 1}</span>
            <div className="flex-1">
              <Meter value={mrr} max={m} />
            </div>
            <span className="num w-12 text-right text-[10px] text-mute">${(m / 1000).toFixed(0)}k</span>
          </div>
        ))}
      </div>
      {zeroStep && <p className="mt-3 text-[12px] text-down">Funnel is zero at {zeroStep.label.toLowerCase()}, so revenue is zero. Fix that step first.</p>}
      {latest && !zeroStep && (
        <p className="num mt-3 text-[11px] text-mute">
          {steps.map((s) => `${s.label} ${s.value ?? '—'}`).join(' → ')}
        </p>
      )}
    </div>
  );
}

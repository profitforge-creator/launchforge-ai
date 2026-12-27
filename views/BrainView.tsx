'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLife } from '@/lib/store';
import { HABITS, type HabitDef } from '@/lib/plan';
import { completion, totalXp } from '@/lib/metrics';
import { useDerived } from '@/lib/useCampaign';
import { LOBES, hash, randomInside, rng, type Lobe, type V3 } from '@/components/brain/anatomy';
import type { BrainNode } from '@/components/brain/scene';

interface BrainRenderer {
  setData: (nodes: BrainNode[], edges: [string, string][]) => void;
  setHue: (hex: string) => void;
  dispose: () => void;
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}
import { Panel, SectionHead, cx } from '@/components/ui/primitives';

const AREAS: { key: Lobe; label: string }[] = [
  { key: 'build', label: 'Build' },
  { key: 'mind', label: 'Mind' },
  { key: 'body', label: 'Body' },
  { key: 'food', label: 'Food' },
  { key: 'detox', label: 'Detox' },
  { key: 'sleep', label: 'Sleep' },
];

/** Which lobe each habit grows in. */
const HABIT_AREA: Record<string, Lobe> = {
  sunlight: 'body', bed_made: 'sleep', spf: 'body', protein_breakfast: 'food', top3_written: 'mind', homework_first: 'mind',
  water_refill: 'food', trained: 'body', fight_micro: 'body', shipped: 'build', posted: 'build', chess: 'mind', reading: 'mind',
  logged_stats: 'mind', phone_down_930: 'detox', no_doomscroll: 'detox', no_sugary_drinks: 'food', no_fried: 'food', lights_out_1030: 'sleep',
};

const HUES = ['#4f8dff', '#38bdf8', '#2dd4bf', '#8b5cf6', '#e879f9'];

export function BrainView() {
  const { today, habits, logs, reviews, projects } = useLife();
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<BrainRenderer | null>(null);
  const [picked, setPicked] = useState<BrainNode | null>(null);
  const [hue, setHue] = useState(HUES[0]!);
  const [failed, setFailed] = useState(false);

  const { nodes, edges, areaScores } = useMemo(() => {
    const ns: BrainNode[] = [];
    const es: [string, string][] = [];
    const scores: Record<string, number> = {};
    ns.push({ id: 'me', label: 'You', area: 'core', pos: [0, 0.05, 0.1], strength: 1, hub: true });
    for (const a of AREAS) {
      const keys = HABITS.filter((h) => HABIT_AREA[h.key] === a.key).map((h) => h.key);
      const s = completion(habits, keys, today, 14);
      scores[a.key] = s;
      ns.push({ id: `area:${a.key}`, label: a.label, area: a.key, pos: LOBES[a.key], strength: Math.max(0.15, s), hub: true });
      es.push(['me', `area:${a.key}`]);
    }
    HABITS.forEach((h: HabitDef) => {
      const area: Lobe = HABIT_AREA[h.key] ?? 'mind';
      const pos = randomInside(rng(hash(h.key)), LOBES[area], 0.26) as V3;
      ns.push({ id: `habit:${h.key}`, label: h.label, area, pos, strength: completion(habits, [h.key], today, 14) });
      es.push([`area:${area}`, `habit:${h.key}`]);
    });
    projects.forEach((p) => {
      const pos = randomInside(rng(hash(p.id)), LOBES.build, 0.32) as V3;
      ns.push({ id: `project:${p.id}`, label: p.name, area: 'build', pos, strength: p.status === 'active' ? 0.9 : p.status === 'shipped' ? 1 : 0.35 });
      es.push(['area:build', `project:${p.id}`]);
    });
    return { nodes: ns, edges: es, areaScores: scores };
  }, [habits, projects, today]);

  useEffect(() => {
    if (!host.current) return;
    let disposed = false;
    const start = async () => {
      // WebGL first (full particle brain); a 2D canvas version keeps it alive on devices without it.
      if (hasWebGL()) {
        try {
          const { LifeBrainScene } = await import('@/components/brain/scene');
          if (disposed || !host.current) return;
          scene.current = new LifeBrainScene(host.current, setPicked);
          return;
        } catch {
          host.current?.replaceChildren();
        }
      }
      const { LifeBrainCanvas } = await import('@/components/brain/canvas2d');
      if (disposed || !host.current) return;
      scene.current = new LifeBrainCanvas(host.current, setPicked);
    };
    start().catch(() => setFailed(true));
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      if (scene.current) {
        scene.current.setData(nodes, edges);
        clearInterval(t);
      }
    }, 50);
    return () => clearInterval(t);
  }, [nodes, edges]);

  useEffect(() => scene.current?.setHue(hue), [hue]);

  const { campaign } = useDerived();
  const xp = totalXp(habits, logs, reviews) + campaign.missionXp;
  const totalChecks = habits.reduce((a, h) => a + h.done.length, 0);
  const strongest = [...AREAS].sort((a, b) => (areaScores[b.key] ?? 0) - (areaScores[a.key] ?? 0));

  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">Neural map · {nodes.length} neurons</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          The <em>brain.</em>
        </h1>
      </div>

      <div className="relative h-[440px] overflow-hidden rounded-[26px] bg-[#05070d] shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]">
        <div ref={host} className="absolute inset-0" />
        {failed && <p className="absolute inset-0 grid place-items-center px-8 text-center text-[13px] text-white/60">This phone couldn’t start 3D graphics. Your numbers below still work.</p>}
        <div className="pointer-events-none absolute left-4 top-4 max-w-[70%] text-[12px] leading-snug text-white/55">
          Every habit is a neuron. The more you do it, the brighter it fires. Drag to turn, tap a neuron.
        </div>
        {picked && (
          <div className="rise absolute inset-x-3 bottom-16 rounded-2xl border border-white/10 bg-white/10 p-3.5 text-white backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] font-medium">{picked.label}</span>
              <span className="num text-[12px] text-white/60">{picked.hub && picked.id === 'me' ? 'core' : `${Math.round(picked.strength * 100)}% · 14d`}</span>
            </div>
          </div>
        )}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-white/10 bg-white/5 p-1.5 backdrop-blur">
          {HUES.map((h) => (
            <button key={h} aria-label={`Brain color ${h}`} onClick={() => setHue(h)} className={cx('press h-6 w-6 rounded-full', h === hue && 'ring-2 ring-white ring-offset-2 ring-offset-black')} style={{ background: h }} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Panel className="p-4">
          <span className="label">Level</span>
          <div className="num mt-1 text-[26px] leading-none">{campaign.current.level.n}</div>
          <div className="num mt-1 text-[10.5px] text-faint">{xp.toLocaleString()} XP</div>
        </Panel>
        <Panel className="p-4">
          <span className="label">Synapses</span>
          <div className="num mt-1 text-[26px] leading-none">{totalChecks}</div>
          <div className="mt-1 text-[10.5px] text-faint">habits checked</div>
        </Panel>
        <Panel className="p-4">
          <span className="label">Days</span>
          <div className="num mt-1 text-[26px] leading-none">{new Set([...logs.map((l) => l.log_date), ...habits.map((h) => h.check_date)]).size}</div>
          <div className="mt-1 text-[10.5px] text-faint">logged</div>
        </Panel>
      </div>

      <Panel className="p-5">
        <SectionHead label="Lobes · 14-day activity" />
        <ul className="space-y-3">
          {strongest.map((a) => {
            const s = areaScores[a.key] ?? 0;
            return (
              <li key={a.key} className="flex items-center gap-3">
                <span className="w-14 text-[13px]">{a.label}</span>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-ink/[.06]">
                  <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${s * 100}%`, background: `linear-gradient(90deg, #1d4ed8, ${hue})` }} />
                </div>
                <span className="num w-10 text-right text-[12px] text-mute">{Math.round(s * 100)}%</span>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

'use client';
import { useState } from 'react';
import { useLife } from '@/lib/store';
import { useDerived } from '@/lib/useCampaign';
import { TRACKS, missionDone, type LevelState, type Mission, type Track } from '@/lib/campaign';
import type { Idea, IdeaStatus } from '@/lib/types';
import { Ring } from '@/components/charts/charts';
import { Button, Empty, Panel, Pill, Segmented, Sheet, cx } from '@/components/ui/primitives';
import { TextField } from '@/components/ui/fields';

export function LevelsView() {
  const [mode, setMode] = useState<'campaign' | 'ideas'>('campaign');
  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">File 2027 · Campaign</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          Rise, in <em>levels.</em>
        </h1>
      </div>
      <Segmented value={mode} onChange={setMode} options={[{ value: 'campaign', label: 'Levels' }, { value: 'ideas', label: 'Idea board' }]} />
      {mode === 'campaign' ? <Campaign /> : <IdeaBoard />}
    </div>
  );
}

function Campaign() {
  const { campaign } = useDerived();
  const [open, setOpen] = useState<number>(campaign.current.level.n);
  const cur = campaign.current;
  return (
    <>
      <Panel ink className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="dossier text-white/50">Level {String(cur.level.n).padStart(2, '0')} · {cur.level.codename}</span>
            <p className="mt-1 font-serif text-[34px] leading-none">{cur.level.name}</p>
            <p className="mt-2 text-[13px] leading-snug text-white/70">{cur.level.brief}</p>
            <p className="num mt-3 text-[11px] text-white/45">
              {campaign.missionXp.toLocaleString()} mission XP · {campaign.rank}/8 cleared
            </p>
          </div>
          <Ring pct={cur.done / cur.level.required} dark size={88}>
            <div className="text-center">
              <div className="num text-[20px] leading-none">
                {Math.min(cur.done, cur.level.required)}/{cur.level.required}
              </div>
              <div className="mt-1 text-[9.5px] text-white/50">to clear</div>
            </div>
          </Ring>
        </div>
      </Panel>

      <ol className="relative">
        <span className="absolute bottom-6 left-[27px] top-6 w-px bg-ink/10" aria-hidden />
        {campaign.levels.map((ls) => (
          <LevelNode key={ls.level.n} ls={ls} isCurrent={ls === cur} open={open === ls.level.n} onToggle={() => setOpen(open === ls.level.n ? 0 : ls.level.n)} />
        ))}
      </ol>
    </>
  );
}

function LevelNode({ ls, isCurrent, open, onToggle }: { ls: LevelState; isCurrent: boolean; open: boolean; onToggle: () => void }) {
  const { level, done, cleared, unlocked } = ls;
  return (
    <li className="relative mb-2">
      <button onClick={onToggle} aria-expanded={open} className="press flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left">
        <span
          className={cx(
            'num relative z-[1] grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[12px]',
            cleared ? 'border border-[rgb(var(--gold))] bg-[rgb(var(--gold)/.12)] gold' : isCurrent ? 'ink' : 'border hair bg-surface text-faint',
          )}
        >
          {cleared ? '✓' : unlocked ? String(level.n).padStart(2, '0') : <Lock />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className={cx('font-serif text-[22px] leading-none', !unlocked && 'text-faint')}>{level.name}</span>
            <span className="dossier truncate text-faint">{level.codename}</span>
          </span>
          <span className="mt-1 block text-[11.5px] text-mute">
            {level.window} · {Math.min(done, level.required)}/{level.required} missions
          </span>
        </span>
        {isCurrent && <Pill tone="ink">Now</Pill>}
      </button>
      {open && (
        <div className="rise ml-[52px] mt-1 space-y-2">
          {!unlocked && <p className="px-1 text-[12px] text-faint">Locked until level {level.n - 1} clears. Progress still counts.</p>}
          {level.missions.map((m) => (
            <MissionCard key={m.key} m={m} locked={!unlocked} />
          ))}
        </div>
      )}
    </li>
  );
}

function MissionCard({ m, locked }: { m: Mission; locked: boolean }) {
  const { logs, habits, reviews, projects, checks, toggleMission } = useLife();
  const { plan } = useDerived();
  const data = { logs, habits, reviews, projects, checks: new Set(checks), proteinFloor: plan.proteinFloor };
  const done = missionDone(m, data);
  const pr = m.measure?.(data);
  return (
    <div className={cx('panel p-3.5', locked && 'opacity-60')}>
      <div className="flex items-start gap-3">
        <span className="dossier mt-0.5 shrink-0 rounded-md border hair px-1.5 py-0.5 text-mute">{TRACKS[m.track].code}</span>
        <div className="min-w-0 flex-1">
          <p className={cx('text-[14px] font-medium leading-snug', done && 'text-mute line-through decoration-ink/20')}>{m.title}</p>
          {m.detail && <p className="mt-0.5 text-[12px] leading-snug text-mute">{m.detail}</p>}
          {pr && (
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1 flex-1 rounded-full bg-ink/[.07]">
                <div className={cx('h-full rounded-full', done ? 'bg-[rgb(var(--gold))]' : 'bg-ink')} style={{ width: `${(pr.value / pr.target) * 100}%` }} />
              </div>
              <span className="num text-[10.5px] text-mute">
                {Number.isInteger(pr.value) ? pr.value.toLocaleString() : pr.value.toFixed(1)}/{pr.target.toLocaleString()}
              </span>
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="num text-[10.5px] gold">+{m.xp}</span>
          {!m.measure && (
            <button
              onClick={() => void toggleMission(m.key)}
              aria-pressed={done}
              aria-label={done ? `Undo ${m.title}` : `Mark ${m.title} done`}
              className={cx('press grid h-7 w-7 place-items-center rounded-full border', done ? 'ink border-transparent' : 'border-ink/20 bg-surface')}
            >
              {done && (
                <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
                  <path d="M2.5 6.2 5 8.6 9.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </button>
          )}
          {m.measure && <span className="text-[10px] text-faint">auto</span>}
        </div>
      </div>
    </div>
  );
}

function Lock() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <rect x="2.5" y="5.5" width="7" height="5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

const COLUMNS: { key: IdeaStatus; label: string }[] = [
  { key: 'idea', label: 'Ideas' },
  { key: 'next', label: 'Next' },
  { key: 'doing', label: 'Doing' },
  { key: 'done', label: 'Done' },
];
const TRACK_KEYS = Object.keys(TRACKS) as Track[];

function IdeaBoard() {
  const { ideas } = useLife();
  const [filter, setFilter] = useState<Track | 'all'>('all');
  const [editing, setEditing] = useState<Idea | 'new' | null>(null);
  const shown = filter === 'all' ? ideas : ideas.filter((i) => i.track === filter);
  return (
    <>
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {(['all', ...TRACK_KEYS] as const).map((t) => (
          <button key={t} onClick={() => setFilter(t)} className={cx('press h-8 shrink-0 rounded-full px-3 text-[12.5px]', filter === t ? 'ink' : 'bg-ink/[.05] text-mute')}>
            {t === 'all' ? 'All' : TRACKS[t].label}
          </button>
        ))}
      </div>
      {ideas.length === 0 ? (
        <Panel className="p-5">
          <Empty
            title="Your board is empty"
            body="Drop every idea here: DevMint features, game mechanics, posts, training tweaks. Move them across as they turn real."
            action={<Button onClick={() => setEditing('new')}>Add the first idea</Button>}
          />
        </Panel>
      ) : (
        <>
          <div className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
            {COLUMNS.map((c) => {
              const list = shown.filter((i) => i.status === c.key);
              return (
                <div key={c.key} className="w-[78%] shrink-0 snap-start">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="label">{c.label}</span>
                    <span className="num text-[11px] text-faint">{list.length}</span>
                  </div>
                  <div className="space-y-2">
                    {list.length === 0 && <div className="rounded-2xl border border-dashed hair p-4 text-center text-[12px] text-faint">Nothing here</div>}
                    {list.map((i) => (
                      <button key={i.id} onClick={() => setEditing(i)} className="press panel block w-full p-3.5 text-left">
                        <span className="dossier text-faint">{TRACKS[i.track].label}</span>
                        <span className="mt-1 block text-[14px] font-medium leading-snug">{i.title}</span>
                        {i.body && <span className="mt-1 line-clamp-2 block text-[12px] text-mute">{i.body}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <Button className="w-full" onClick={() => setEditing('new')}>
            Add idea
          </Button>
        </>
      )}
      {editing && <IdeaSheet idea={editing === 'new' ? null : editing} defaultTrack={filter === 'all' ? 'devmint' : filter} onClose={() => setEditing(null)} />}
    </>
  );
}

function IdeaSheet({ idea, defaultTrack, onClose }: { idea: Idea | null; defaultTrack: Track; onClose: () => void }) {
  const { saveIdea, removeIdea } = useLife();
  const [title, setTitle] = useState(idea?.title ?? '');
  const [body, setBody] = useState(idea?.body ?? '');
  const [track, setTrack] = useState<Track>(idea?.track ?? defaultTrack);
  const [status, setStatus] = useState<IdeaStatus>(idea?.status ?? 'idea');
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open onClose={onClose} title={idea ? 'Edit idea' : 'New idea'}>
      <TextField label="Idea" value={title} onChange={setTitle} max={120} placeholder="One line" />
      <TextField label="Notes" value={body} onChange={setBody} multiline max={2000} />
      <span className="label mb-1.5 mt-2 block">Track</span>
      <div className="flex flex-wrap gap-1.5">
        {TRACK_KEYS.map((t) => (
          <button key={t} onClick={() => setTrack(t)} className={cx('press h-8 rounded-full px-3 text-[12.5px]', track === t ? 'ink' : 'bg-ink/[.05] text-mute')}>
            {TRACKS[t].label}
          </button>
        ))}
      </div>
      <span className="label mb-1.5 mt-3 block">Column</span>
      <Segmented value={status} onChange={setStatus} options={COLUMNS.map((c) => ({ value: c.key, label: c.label }))} />
      <div className="mt-4 flex gap-2">
        {idea && (
          <Button variant="ghost" className="text-down" onClick={async () => { await removeIdea(idea.id); onClose(); }}>
            Remove
          </Button>
        )}
        <Button
          className="flex-1"
          disabled={busy || !title.trim()}
          onClick={async () => {
            setBusy(true);
            if (await saveIdea({ title, body: body.trim() || null, track, status }, idea?.id)) onClose();
            setBusy(false);
          }}
        >
          {busy ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </Sheet>
  );
}

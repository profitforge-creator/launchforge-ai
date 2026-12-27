'use client';
import { useState } from 'react';
import { useLife } from '@/lib/store';
import type { Project, ProjectStatus, ProjectTrack } from '@/lib/types';
import { Button, Empty, Panel, Pill, SectionHead, Segmented, Sheet } from '@/components/ui/primitives';
import { TextField } from '@/components/ui/fields';

/** What he told us he's working on (Dec 26 ask). Offered as one tap, never inserted without it. */
const STARTERS: { name: string; track: ProjectTrack; next_step: string | null; status: ProjectStatus }[] = [
  { name: 'DevMint', track: 'business', status: 'blocked', next_step: 'Run ads, then turn on payments' },
  { name: 'Sirius', track: 'app', status: 'active', next_step: null },
  { name: 'Survive Your Anime', track: 'game', status: 'active', next_step: null },
  { name: 'New game track', track: 'game', status: 'active', next_step: null },
  { name: 'Discord community', track: 'community', status: 'active', next_step: null },
];

const STATUS_TONE: Record<ProjectStatus, 'up' | 'down' | 'plain' | 'blue'> = { active: 'up', blocked: 'down', paused: 'plain', shipped: 'blue' };
const TRACKS: { value: ProjectTrack; label: string }[] = [
  { value: 'business', label: 'Business' },
  { value: 'game', label: 'Game' },
  { value: 'app', label: 'App' },
  { value: 'community', label: 'Community' },
];

export function ProjectsCard({ tracks, label = 'Working on', bare = false }: { tracks?: ProjectTrack[]; label?: string; bare?: boolean }) {
  const { projects: all, saveProject, removeProject } = useLife();
  const projects = tracks ? all.filter((p) => tracks.includes(p.track)) : all;
  const starters = tracks ? STARTERS.filter((s) => tracks.includes(s.track)) : STARTERS;
  const [editing, setEditing] = useState<Project | 'new' | null>(null);
  const [adding, setAdding] = useState(false);

  return (
    <Wrap bare={bare}>
      <SectionHead
        label={label}
        right={
          projects.length > 0 && (
            <button className="press text-[13px] font-medium" onClick={() => setEditing('new')}>
              + Add
            </button>
          )
        }
      />
      {projects.length === 0 ? (
        <Empty
          title="Nothing here yet"
          body={starters.length ? `You mentioned ${starters.map((s) => s.name).join(', ')}.` : 'Add what you’re building here.'}
          action={
            <div className="mt-2 flex flex-wrap gap-2">
              {starters.length > 0 && <Button
                disabled={adding}
                onClick={async () => {
                  setAdding(true);
                  for (const s of starters) await saveProject(s);
                  setAdding(false);
                }}
              >
                {adding ? 'Adding…' : starters.length === 1 ? `Add ${starters[0]!.name}` : `Add these ${starters.length}`}
              </Button>}
              <Button variant="ghost" onClick={() => setEditing('new')}>
                Add my own
              </Button>
            </div>
          }
        />
      ) : (
        <ul className="divide-y divide-ink/[.07]">
          {projects.map((p) => (
            <li key={p.id}>
              <button onClick={() => setEditing(p)} className="press flex w-full items-start justify-between gap-3 py-3 text-left">
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium">{p.name}</span>
                  <span className="block truncate text-[12.5px] text-mute">{p.next_step ?? 'No next step yet'}</span>
                </span>
                <Pill tone={STATUS_TONE[p.status]}>{p.status}</Pill>
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <ProjectSheet
          project={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            const ok = await saveProject(input, editing === 'new' ? undefined : editing.id);
            if (ok) setEditing(null);
          }}
          onDelete={editing === 'new' ? undefined : async () => {
            await removeProject(editing.id);
            setEditing(null);
          }}
        />
      )}
    </Wrap>
  );
}

function Wrap({ bare, children }: { bare: boolean; children: React.ReactNode }) {
  return bare ? <div className="mt-4 border-t hair pt-4">{children}</div> : <Panel className="p-5">{children}</Panel>;
}

function ProjectSheet({ project, onClose, onSave, onDelete }: {
  project: Project | null;
  onClose: () => void;
  onSave: (p: { name: string; track: ProjectTrack; status: ProjectStatus; next_step: string | null }) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(project?.name ?? '');
  const [track, setTrack] = useState<ProjectTrack>(project?.track ?? 'business');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'active');
  const [next, setNext] = useState(project?.next_step ?? '');
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open onClose={onClose} title={project ? project.name : 'New project'}>
      <TextField label="Name" value={name} onChange={setName} max={80} />
      <span className="label mb-1.5 mt-2 block">Track</span>
      <Segmented value={track} onChange={setTrack} options={TRACKS} />
      <span className="label mb-1.5 mt-3 block">Status</span>
      <Segmented value={status} onChange={setStatus} options={[{ value: 'active', label: 'Active' }, { value: 'blocked', label: 'Blocked' }, { value: 'paused', label: 'Paused' }, { value: 'shipped', label: 'Shipped' }]} />
      <div className="mt-2">
        <TextField label="Next step" value={next} onChange={setNext} placeholder="The one thing that moves it" max={280} />
      </div>
      <div className="mt-4 flex gap-2">
        {onDelete && (
          <Button variant="ghost" className="text-down" onClick={() => void onDelete()}>
            Remove
          </Button>
        )}
        <Button
          className="flex-1"
          disabled={busy || !name.trim()}
          onClick={async () => {
            setBusy(true);
            await onSave({ name, track, status, next_step: next.trim() || null });
            setBusy(false);
          }}
        >
          {busy ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </Sheet>
  );
}

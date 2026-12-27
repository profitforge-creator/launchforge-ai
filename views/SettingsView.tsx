'use client';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useLife } from '@/lib/store';
import { uploadBackground } from '@/lib/data/api';
import { supabase } from '@/lib/supabase/client';
import type { Background, Profile } from '@/lib/types';
import { Button, Panel, SectionHead, Segmented, cx } from '@/components/ui/primitives';
import { Stepper, TextField } from '@/components/ui/fields';

const BACKGROUNDS: { value: Background; label: string; swatch: string }[] = [
  { value: 'none', label: 'Plain', swatch: 'bg-paper' },
  { value: 'grid', label: 'Blueprint', swatch: 'bg-grid bg-paper' },
  { value: 'carbon', label: 'Carbon', swatch: 'bg-carbon' },
  { value: 'skyline', label: 'Skyline', swatch: 'bg-gradient-to-b from-paper to-[#0c1220]' },
  { value: 'custom', label: 'Your image', swatch: 'bg-paper' },
];

export function SettingsView({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const { profile, saveProfile } = useLife();
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState(profile.display_name ?? '');
  const [height, setHeight] = useState<number | null>(profile.height_in);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    try {
      const { data } = await supabase().auth.getUser();
      if (!data.user) throw new Error('Sign in again to upload.');
      const path = await uploadBackground(data.user.id, f);
      if (await saveProfile({ background: 'custom', background_path: path })) toast.success('Background set');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed. Try again.');
    } finally {
      setUploading(false);
      if (file.current) file.current.value = '';
    }
  }

  const set = (patch: Partial<Profile>) => void saveProfile(patch);

  return (
    <div className="space-y-3">
      <div className="pt-1">
        <p className="dossier text-mute">Settings · personal file</p>
        <h1 className="mt-1 font-serif text-[40px] leading-[0.95]">
          Your <em>setup.</em>
        </h1>
      </div>

      <Panel className="p-5">
        <SectionHead label="Display" />
        <Segmented
          value={profile.theme}
          onChange={(theme) => set({ theme })}
          options={[
            { value: 'wayne', label: 'Day · White' },
            { value: 'cave', label: 'Night · Black' },
          ]}
        />
        <div className="mt-5">
          <span className="label">Background</span>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.value}
                onClick={() => (b.value === 'custom' ? file.current?.click() : set({ background: b.value }))}
                className="press flex flex-col items-center gap-1.5"
                aria-pressed={profile.background === b.value}
              >
                <span className={cx('h-14 w-full rounded-xl border', b.swatch, profile.background === b.value ? 'border-ink ring-1 ring-ink' : 'hair')}>
                  {b.value === 'custom' && <span className="grid h-full place-items-center text-[18px] text-mute">{uploading ? '…' : '+'}</span>}
                </span>
                <span className="text-[10.5px] text-mute">{b.label}</span>
              </button>
            ))}
          </div>
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        </div>
        <Slider label="Texture" value={profile.texture} onChange={(texture) => set({ texture })} />
        {profile.background === 'custom' && <Slider label="Image dim" value={profile.dim} max={0.95} onChange={(dim) => set({ dim })} />}
      </Panel>

      <Panel className="p-5">
        <SectionHead label="You" />
        <TextField label="What Apex calls you" value={name} onChange={setName} max={40} />
        <Stepper label="Height" unit="in" value={height} onChange={setHeight} min={48} max={96} start={73} />
        <p className="pb-2 text-[11.5px] text-faint">{height ? `${Math.floor(height / 12)}′${Math.round(height % 12)}″` : 'Used for BMI only.'}</p>
        <span className="label mb-1.5 mt-2 block">Goal</span>
        <Segmented
          value={profile.goal}
          onChange={(goal) => set({ goal })}
          options={[
            { value: 'cut', label: 'Cut' },
            { value: 'recomp', label: 'Lean + defined' },
            { value: 'lean_gain', label: 'Lean gain' },
          ]}
        />
        <Button
          variant="ghost"
          className="mt-4 w-full"
          onClick={async () => {
            if (await saveProfile({ display_name: name.trim() || null, height_in: height })) toast.success('Saved');
          }}
        >
          Save name + height
        </Button>
      </Panel>

      <Panel className="p-5">
        <SectionHead label="Account" />
        <p className="truncate text-[14px]">{email}</p>
        <p className="mb-4 mt-1 text-[12px] leading-relaxed text-mute">Your data lives in your own database, locked to this account. Add Apex to your Home Screen from Safari’s Share menu.</p>
        <Button variant="ghost" className="w-full" onClick={onSignOut}>
          Sign out
        </Button>
      </Panel>
    </div>
  );
}

function Slider({ label, value, onChange, max = 1 }: { label: string; value: number; onChange: (v: number) => void; max?: number }) {
  const [v, setV] = useState(value);
  return (
    <label className="mt-4 block">
      <span className="flex justify-between">
        <span className="label">{label}</span>
        <span className="num text-[11px] text-mute">{Math.round((v / max) * 100)}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={0.05}
        value={v}
        onChange={(e) => setV(Number(e.target.value))}
        onPointerUp={() => onChange(v)}
        onKeyUp={() => onChange(v)}
        className="mt-2 w-full accent-[rgb(var(--ink))]"
      />
    </label>
  );
}

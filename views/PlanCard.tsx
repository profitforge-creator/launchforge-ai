'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLife } from '@/lib/store';
import { useDerived } from '@/lib/useCampaign';
import { lastNDays, shortDate } from '@/lib/dates';
import { series } from '@/lib/metrics';
import { AreaLine } from '@/components/charts/charts';
import { Button, Panel, Sheet } from '@/components/ui/primitives';
import { Stepper } from '@/components/ui/fields';

/** Weigh-in + the plan it produces. The one place his weight turns into targets. */
export function PlanCard() {
  const { logs, today, profile } = useLife();
  const { plan } = useDerived();
  const [open, setOpen] = useState(false);
  const days = lastNDays(today, 30);
  const weighedToday = logs.some((l) => l.log_date === today && l.weight_lb !== null);

  return (
    <Panel ink className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="dossier text-white/50">Personal plan · {profile.goal === 'cut' ? 'cut' : profile.goal === 'lean_gain' ? 'lean gain' : 'lean + defined'}</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={`num text-[40px] leading-none ${plan.weightLb ? '' : 'text-white/30'}`}>{plan.weightLb ?? '—'}</span>
            <span className="text-[13px] text-white/50">lb</span>
          </div>
        </div>
        <Button className="!bg-white !bg-none !text-black" onClick={() => setOpen(true)}>
          {weighedToday ? 'Update weight' : 'Weigh in'}
        </Button>
      </div>

      {plan.ready ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Cell label="Protein" value={`${plan.protein.min}–${plan.protein.max}`} unit="g" />
            <Cell label="Calories" value={`${plan.calories!.min.toLocaleString()}–${plan.calories!.max.toLocaleString()}`} unit="kcal" />
            <Cell label="Fat" value={`${plan.fat!.min}–${plan.fat!.max}`} unit="g" />
            <Cell label="Carbs" value={`${plan.carbs!.min}–${plan.carbs!.max}`} unit="g" />
            <Cell label="Water" value={plan.waterL.toFixed(2).replace(/0$/, '')} unit="L" />
            <Cell label="Per meal" value={`~${plan.perMealProtein}`} unit="g protein" />
          </div>
          <p className="mt-4 text-[11.5px] leading-relaxed text-white/50">
            {plan.maintenance!.source === 'measured'
              ? `Maintenance ${plan.maintenance!.kcal.toLocaleString()} kcal, from your own logged week.`
              : `Maintenance ~${plan.maintenance!.kcal.toLocaleString()} kcal is an estimate for 6 sessions a week. After 7 days of logged calories it switches to your real number.`}{' '}
            Judge it by waist and photos, not the scale.
          </p>
        </>
      ) : (
        <p className="mt-4 text-[13px] leading-relaxed text-white/70">Weigh in once and every target here is set from your weight: protein, calories, macros and water. Re-weigh this week; the last number you gave was 174 lb in November.</p>
      )}

      {logs.some((l) => l.weight_lb !== null) && (
        <div className="mt-4">
          <span className="label">Weight · 30 days</span>
          <div className="mt-1">
            <AreaLine values={series(logs, 'weight_lb', days)} height={70} dark labels={[shortDate(days[0]!), 'today']} />
          </div>
        </div>
      )}
      {open && <WeighInSheet onClose={() => setOpen(false)} />}
    </Panel>
  );
}

function Cell({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-xl bg-white/[.06] px-3 py-2.5">
      <div className="label">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="num text-[17px] leading-none">{value}</span>
        <span className="text-[10.5px] text-white/45">{unit}</span>
      </div>
    </div>
  );
}

function WeighInSheet({ onClose }: { onClose: () => void }) {
  const { weighIn } = useLife();
  const { plan } = useDerived();
  const [lb, setLb] = useState<number | null>(plan.weightLb);
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open onClose={onClose} title="Weigh in">
      <p className="mb-2 text-[13px] text-mute">Morning, after the bathroom, before food. Three times a week is enough.</p>
      <Stepper label="Weight" unit="lb" value={lb} onChange={setLb} step={0.2} min={50} max={500} decimals={1} start={174} />
      <Button
        className="mt-4 w-full"
        disabled={busy || lb === null}
        onClick={async () => {
          if (lb === null) return;
          setBusy(true);
          if (await weighIn(lb)) {
            toast.success('Weight saved. Your plan updated.');
            onClose();
          }
          setBusy(false);
        }}
      >
        {busy ? 'Saving…' : 'Save weight'}
      </Button>
    </Sheet>
  );
}

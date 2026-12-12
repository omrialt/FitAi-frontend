import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StitchIcon } from '../common/StitchIcon';
import { WeightReps } from '../common/WeightReps';
import { warmupSets } from './warmup';

/**
 * The warm-up ramp for the first heavy exercise of a muscle, folded away
 * behind one button above its first set.
 *
 * The ticks are a checklist and nothing more: they live in this component
 * and never reach the session (see `warmup.ts`).
 */
export function WarmupSets({
  workingKg,
  barKg,
}: {
  workingKg: number;
  barKg: number;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState<Set<number>>(() => new Set());

  const steps = warmupSets(workingKg, barKg);
  if (steps.length === 0) return null;

  const toggle = (index: number) =>
    setTicked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-secondary hover:bg-secondary/10"
      >
        <StitchIcon name="bolt" size={14} />
        {t('workout.warmupToggle', { count: steps.length })}
        <StitchIcon name={open ? 'expand_less' : 'expand_more'} size={14} />
      </button>

      {open && (
        <ul className="mt-1 flex flex-col gap-1 border-s-2 border-secondary/40 ps-3">
          {steps.map((step, i) => (
            <li key={i}>
              <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={ticked.has(i)}
                  onChange={() => toggle(i)}
                  className="h-5 w-5 accent-[var(--color-secondary)]"
                />
                <span
                  className={
                    ticked.has(i)
                      ? 'text-on-surface-variant line-through'
                      : 'font-semibold text-on-surface'
                  }
                >
                  <WeightReps weight={step.weight} reps={step.reps} />
                </span>
              </label>
            </li>
          ))}
          <li className="text-[11px] text-on-surface-variant">
            {t('workout.warmupNotLogged')}
          </li>
        </ul>
      )}
    </div>
  );
}

import { calculatePlates } from './plateMath';

/**
 * Warm-up sets before a heavy working set: the empty bar, then 50%, 70% and
 * 85% of the working weight for fewer and fewer reps.
 *
 * Every weight is rounded down to something the bar can actually be loaded
 * to with ordinary plates (2.5kg and up — nobody reaches for the 1.25s to
 * warm up). A step that rounds onto the bar, onto the step before it, or onto
 * the working weight itself is dropped rather than repeated.
 *
 * These are never logged: a warm-up counted as volume would inflate every
 * weekly total, personal best and fatigue figure the log feeds.
 */

export interface WarmupStep {
  weight: number;
  reps: number;
}

const WARMUP_PLATES_KG = [25, 20, 15, 10, 5, 2.5];

/** Below this much over the bar, a warm-up ramp is more work than it saves. */
export const WARMUP_MIN_OVER_BAR_KG = 20;

const RAMP: { percent: number; reps: number }[] = [
  { percent: 50, reps: 5 },
  { percent: 70, reps: 3 },
  { percent: 85, reps: 1 },
];

function loadable(targetKg: number, barKg: number): number {
  if (barKg <= 0) {
    // No bar (dumbbells, a machine stack): the nearest 2.5 below.
    return Math.floor(targetKg / 2.5) * 2.5;
  }
  return calculatePlates(targetKg, barKg, WARMUP_PLATES_KG)?.achieved ?? barKg;
}

export function warmupSets(workingKg: number, barKg: number): WarmupStep[] {
  if (!Number.isFinite(workingKg) || workingKg <= 0) return [];
  if (workingKg < Math.max(barKg, 0) + WARMUP_MIN_OVER_BAR_KG) return [];

  const steps: WarmupStep[] = [];
  if (barKg > 0) steps.push({ weight: barKg, reps: 10 });

  for (const { percent, reps } of RAMP) {
    const weight = loadable((workingKg * percent) / 100, barKg);
    const previous = steps[steps.length - 1]?.weight ?? 0;
    if (weight <= previous || weight >= workingKg) continue;
    steps.push({ weight, reps });
  }

  return steps;
}

import type { Readiness } from '../../types/workout-session.types';

/**
 * The pre-workout check-in, reduced to one number and one decision.
 *
 * Same formula as the server (`readinessScore`): soreness runs the other way
 * from sleep and energy, so it is turned around before the three are averaged.
 */
export function readinessScore(r: Readiness): number {
  return (r.sleep + r.energy + (6 - r.soreness)) / 3;
}

export const QUESTIONS: (keyof Readiness)[] = ['sleep', 'soreness', 'energy'];

/** Whether every question has an answer; a half-answered check-in is not one. */
export function isComplete(value: Partial<Readiness>): value is Readiness {
  return QUESTIONS.every((q) => typeof value[q] === 'number');
}

/** At or below this, the screen offers today's lighter version. */
export const LIGHT_DAY_THRESHOLD = 2;

export function suggestsLightDay(r: Readiness | null): boolean {
  return r !== null && readinessScore(r) <= LIGHT_DAY_THRESHOLD;
}

/** Same rounding as the deload prescription: down to 2.5kg, never to zero. */
export function roundDownToIncrement(kg: number): number {
  if (!(kg > 0)) return 0;
  return Math.max(2.5, Math.floor(kg / 2.5) * 2.5);
}

export const LIGHT_LOAD = 0.9;

interface LightenableSet {
  targetWeight: number;
  weight: string;
  done: boolean;
}

/**
 * Today's lighter version of a workout: 90% of the load and one set fewer
 * per exercise, never below one set.
 *
 * Only sets not yet done change: a set already performed is a fact, and the
 * lighter day starts from where the user is. The plan itself is untouched —
 * this is applied to the session draft only.
 */
export function lightenDraft<
  S extends LightenableSet,
  E extends { sets: S[] },
>(exercises: E[]): E[] {
  return exercises.map((exercise) => {
    const lighter = exercise.sets.map((set) => {
      if (set.done) return set;
      const typed = Number(set.weight);
      return {
        ...set,
        targetWeight: roundDownToIncrement(set.targetWeight * LIGHT_LOAD),
        weight:
          set.weight !== '' && Number.isFinite(typed) && typed > 0
            ? String(roundDownToIncrement(typed * LIGHT_LOAD))
            : set.weight,
      };
    });

    // Drop the last set that is still to do, if that leaves at least one.
    const lastOpen = lighter.map((s) => s.done).lastIndexOf(false);
    const sets =
      lighter.length > 1 && lastOpen !== -1
        ? lighter.filter((_, i) => i !== lastOpen)
        : lighter;

    return { ...exercise, sets };
  });
}

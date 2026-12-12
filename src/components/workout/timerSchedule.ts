/**
 * The interval timer's schedule as data: a list of phases, and where a given
 * moment falls in it.
 *
 * Elapsed time is measured from a start timestamp, never counted in ticks, so
 * a phone that slept for thirty seconds wakes on the right phase — the same
 * rule as the rest timer's deadline.
 */

export type TimerMode = 'emom' | 'amrap' | 'intervals' | 'tabata';

export interface TimerConfig {
  mode: TimerMode;
  /** EMOM and AMRAP: total minutes. */
  minutes: number;
  /** Intervals: seconds of work and of rest, and how many rounds. */
  work: number;
  rest: number;
  rounds: number;
}

export type PhaseKind = 'prep' | 'work' | 'rest';

export interface Phase {
  kind: PhaseKind;
  seconds: number;
  /** 1-based; 0 for the get-ready countdown. */
  round: number;
}

export const PREP_SECONDS = 10;

export const DEFAULT_CONFIG: TimerConfig = {
  mode: 'emom',
  minutes: 10,
  work: 40,
  rest: 20,
  rounds: 8,
};

/** Tabata is a fixed protocol, not a setting: 20 on, 10 off, eight times. */
export const TABATA = { work: 20, rest: 10, rounds: 8 };

export function timerPhases(config: TimerConfig): Phase[] {
  const phases: Phase[] = [{ kind: 'prep', seconds: PREP_SECONDS, round: 0 }];
  const minutes = Math.max(1, Math.min(120, Math.round(config.minutes)));

  switch (config.mode) {
    case 'emom':
      for (let r = 1; r <= minutes; r += 1) {
        phases.push({ kind: 'work', seconds: 60, round: r });
      }
      break;
    case 'amrap':
      phases.push({ kind: 'work', seconds: minutes * 60, round: 1 });
      break;
    case 'intervals':
    case 'tabata': {
      const { work, rest, rounds } =
        config.mode === 'tabata'
          ? TABATA
          : {
              work: Math.max(5, Math.min(3600, Math.round(config.work))),
              rest: Math.max(0, Math.min(3600, Math.round(config.rest))),
              rounds: Math.max(1, Math.min(100, Math.round(config.rounds))),
            };
      for (let r = 1; r <= rounds; r += 1) {
        phases.push({ kind: 'work', seconds: work, round: r });
        // No rest after the last round: the workout is over, not resting.
        if (rest > 0 && r < rounds) phases.push({ kind: 'rest', seconds: rest, round: r });
      }
      break;
    }
  }

  return phases;
}

export function totalSeconds(phases: Phase[]): number {
  return phases.reduce((sum, p) => sum + p.seconds, 0);
}

export interface PhasePosition {
  index: number;
  phase: Phase;
  /** Whole seconds left in this phase, rounded up so "0" means it is over. */
  remaining: number;
  done: boolean;
}

export function phaseAt(phases: Phase[], elapsedMs: number): PhasePosition {
  let start = 0;
  for (let index = 0; index < phases.length; index += 1) {
    const end = start + phases[index].seconds * 1000;
    if (elapsedMs < end) {
      return {
        index,
        phase: phases[index],
        remaining: Math.ceil((end - Math.max(0, elapsedMs)) / 1000),
        done: false,
      };
    }
    start = end;
  }
  const last = phases.length - 1;
  return { index: last, phase: phases[last], remaining: 0, done: true };
}

/** Epoch times at which each phase after the first begins, and the finish. */
export function phaseBoundaries(
  phases: Phase[],
  startedAt: number,
): { at: number; next: Phase | null }[] {
  const out: { at: number; next: Phase | null }[] = [];
  let at = startedAt;
  phases.forEach((phase, i) => {
    at += phase.seconds * 1000;
    out.push({ at, next: phases[i + 1] ?? null });
  });
  return out;
}

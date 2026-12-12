import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CONFIG,
  PREP_SECONDS,
  phaseAt,
  phaseBoundaries,
  timerPhases,
  totalSeconds,
} from './timerSchedule';

describe('timerPhases', () => {
  it('EMOM is one minute per round after the get-ready', () => {
    const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'emom', minutes: 3 });
    expect(phases.map((p) => [p.kind, p.seconds, p.round])).toEqual([
      ['prep', PREP_SECONDS, 0],
      ['work', 60, 1],
      ['work', 60, 2],
      ['work', 60, 3],
    ]);
  });

  it('AMRAP is one long block', () => {
    const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'amrap', minutes: 12 });
    expect(phases.slice(1)).toEqual([{ kind: 'work', seconds: 720, round: 1 }]);
  });

  it('intervals alternate work and rest with no rest after the last round', () => {
    const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'intervals', work: 30, rest: 15, rounds: 2 });
    expect(phases.slice(1).map((p) => p.kind)).toEqual(['work', 'rest', 'work']);
  });

  it('tabata ignores the settings: 20/10 x 8, four minutes', () => {
    const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'tabata', work: 99, rest: 99, rounds: 2 });
    expect(totalSeconds(phases) - PREP_SECONDS).toBe(8 * 20 + 7 * 10);
  });

  it('clamps silly settings', () => {
    const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'intervals', work: 0, rest: -3, rounds: 0 });
    expect(phases.slice(1)).toEqual([{ kind: 'work', seconds: 5, round: 1 }]);
  });
});

describe('phaseAt', () => {
  const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'intervals', work: 30, rest: 15, rounds: 2 });

  it('starts in the get-ready countdown', () => {
    expect(phaseAt(phases, 0)).toMatchObject({ index: 0, remaining: PREP_SECONDS, done: false });
  });

  it('finds the phase from elapsed time, however long the phone slept', () => {
    const at = (PREP_SECONDS + 30 + 5) * 1000;
    expect(phaseAt(phases, at)).toMatchObject({ phase: { kind: 'rest', round: 1 }, remaining: 10 });
  });

  it('is done after the last phase', () => {
    expect(phaseAt(phases, 10_000_000).done).toBe(true);
  });
});

describe('phaseBoundaries', () => {
  it('lists every change and the finish', () => {
    const phases = timerPhases({ ...DEFAULT_CONFIG, mode: 'emom', minutes: 2 });
    const b = phaseBoundaries(phases, 1000);
    expect(b.map((x) => x.at)).toEqual([11_000, 71_000, 131_000]);
    expect(b[b.length - 1].next).toBeNull();
  });
});

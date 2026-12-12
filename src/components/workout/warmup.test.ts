import { describe, expect, it } from 'vitest';

import { warmupSets } from './warmup';

describe('warmupSets', () => {
  it('ramps from the empty bar to 85%', () => {
    expect(warmupSets(100, 20)).toEqual([
      { weight: 20, reps: 10 },
      { weight: 50, reps: 5 },
      { weight: 70, reps: 3 },
      { weight: 85, reps: 1 },
    ]);
  });

  it('rounds down to what 2.5kg plates and up can load', () => {
    // 50% of 117.5 = 58.75 -> 55; 70% = 82.25 -> 80; 85% = 99.875 -> 95.
    expect(warmupSets(117.5, 20).map((s) => s.weight)).toEqual([20, 55, 80, 95]);
  });

  it('drops a step that would repeat the one before it', () => {
    // 50% of 45 = 22.5 -> 20 (the bar again), 70% = 31.5 -> 30, 85% = 38.25 -> 35.
    expect(warmupSets(45, 20).map((s) => s.weight)).toEqual([20, 30, 35]);
  });

  it('says nothing for a light working set', () => {
    expect(warmupSets(35, 20)).toEqual([]);
    expect(warmupSets(0, 20)).toEqual([]);
    expect(warmupSets(Number.NaN, 20)).toEqual([]);
  });

  it('works without a bar, in 2.5kg steps', () => {
    expect(warmupSets(40, 0)).toEqual([
      { weight: 20, reps: 5 },
      { weight: 27.5, reps: 3 },
      { weight: 32.5, reps: 1 },
    ]);
  });
});

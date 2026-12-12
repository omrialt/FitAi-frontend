import { describe, expect, it } from 'vitest';

import { lightenDraft, readinessScore, suggestsLightDay } from './readiness';

const set = (weight: string, targetWeight: number, done = false) => ({
  weight,
  targetWeight,
  done,
});

describe('readiness', () => {
  it('turns soreness around before averaging', () => {
    expect(readinessScore({ sleep: 5, soreness: 1, energy: 5 })).toBe(5);
    expect(readinessScore({ sleep: 1, soreness: 5, energy: 1 })).toBe(1);
  });

  it('offers the light day only for a low score', () => {
    expect(suggestsLightDay({ sleep: 2, soreness: 4, energy: 2 })).toBe(true);
    expect(suggestsLightDay({ sleep: 3, soreness: 3, energy: 3 })).toBe(false);
    expect(suggestsLightDay(null)).toBe(false);
  });
});

describe('lightenDraft', () => {
  it('takes 10% off, rounded down to 2.5, and drops one set', () => {
    const [out] = lightenDraft([
      { name: 'Bench', sets: [set('100', 100), set('100', 100), set('', 100)] },
    ]);

    expect(out.sets).toHaveLength(2);
    expect(out.sets[0]).toMatchObject({ weight: '90', targetWeight: 90 });
    expect(out.name).toBe('Bench');
  });

  it('leaves sets already done alone', () => {
    const [out] = lightenDraft([
      { sets: [set('100', 100, true), set('100', 100), set('100', 100)] },
    ]);

    expect(out.sets[0]).toMatchObject({ weight: '100', done: true });
    expect(out.sets).toHaveLength(2);
    expect(out.sets[1].weight).toBe('90');
  });

  it('never goes below one set', () => {
    const [out] = lightenDraft([{ sets: [set('62.5', 60)] }]);
    expect(out.sets).toHaveLength(1);
    expect(out.sets[0]).toMatchObject({ weight: '55', targetWeight: 52.5 });
  });

  it('keeps an empty weight empty', () => {
    const [out] = lightenDraft([{ sets: [set('', 0), set('', 0)] }]);
    expect(out.sets[0].weight).toBe('');
  });
});

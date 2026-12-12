import { beforeEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_EQUIPMENT,
  GYM_PROFILES_KEY,
  readEquipment,
  saveEquipment,
} from './gymProfiles';
import { EQUIPMENT } from '../../types/exercise.types';

describe('gym profiles', () => {
  beforeEach(() => localStorage.clear());

  it('starts from the defaults', () => {
    expect(readEquipment('home')).toEqual(DEFAULT_EQUIPMENT.home);
    expect(readEquipment('gym')).toEqual([...EQUIPMENT]);
  });

  it('remembers an edited profile', () => {
    saveEquipment('home', ['kettlebell', 'bodyweight']);
    expect(readEquipment('home')).toEqual(['kettlebell', 'bodyweight']);
    expect(readEquipment('travel')).toEqual(DEFAULT_EQUIPMENT.travel);
  });

  it('ignores junk in storage', () => {
    localStorage.setItem(GYM_PROFILES_KEY, '{"home":["laser","band"]}');
    expect(readEquipment('home')).toEqual(['band']);
    localStorage.setItem(GYM_PROFILES_KEY, 'not json');
    expect(readEquipment('home')).toEqual(DEFAULT_EQUIPMENT.home);
  });
});

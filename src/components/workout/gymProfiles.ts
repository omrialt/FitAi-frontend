import { EQUIPMENT } from '../../types/exercise.types';
import type { Equipment } from '../../types/exercise.types';

/**
 * Where the user trains today, and what is there.
 *
 * Three fixed places with editable equipment, kept on the device: the answer
 * is a property of where the phone is, and the phone is what goes to the gym.
 * The gym has everything and is not editable — it is the plan as written.
 */

export type GymProfileId = 'gym' | 'home' | 'travel';

export const GYM_PROFILE_IDS: GymProfileId[] = ['gym', 'home', 'travel'];

export const DEFAULT_EQUIPMENT: Record<GymProfileId, Equipment[]> = {
  gym: [...EQUIPMENT],
  home: ['dumbbell', 'bodyweight', 'band'],
  travel: ['bodyweight', 'band'],
};

export const GYM_PROFILES_KEY = 'fitai-gym-profiles';

type Stored = Partial<Record<Exclude<GymProfileId, 'gym'>, Equipment[]>>;

function readStored(): Stored {
  try {
    const raw = localStorage.getItem(GYM_PROFILES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Stored) : {};
  } catch {
    return {};
  }
}

/** Only known equipment survives a read: storage is not trusted input. */
function clean(list: unknown): Equipment[] | null {
  if (!Array.isArray(list)) return null;
  return list.filter((e): e is Equipment =>
    (EQUIPMENT as readonly string[]).includes(e as string),
  );
}

export function readEquipment(id: GymProfileId): Equipment[] {
  if (id === 'gym') return [...EQUIPMENT];
  return clean(readStored()[id]) ?? [...DEFAULT_EQUIPMENT[id]];
}

export function saveEquipment(
  id: Exclude<GymProfileId, 'gym'>,
  equipment: Equipment[],
): void {
  try {
    localStorage.setItem(
      GYM_PROFILES_KEY,
      JSON.stringify({ ...readStored(), [id]: equipment }),
    );
  } catch {
    // Private mode or a full quota: the choice still applies to this workout.
  }
}

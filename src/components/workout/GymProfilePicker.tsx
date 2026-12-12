import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StitchIcon } from '../common/StitchIcon';
import { EQUIPMENT } from '../../types/exercise.types';
import type { Equipment } from '../../types/exercise.types';
import {
  GYM_PROFILE_IDS,
  readEquipment,
  saveEquipment,
  type GymProfileId,
} from './gymProfiles';

/**
 * "Where are you training today?" — three chips above the workout.
 *
 * Picking home or travel hands the page the equipment that is there, and the
 * page rewrites the session (never the plan) around it. The pencil edits what
 * home or travel has, once, and the device remembers.
 */

export interface AdaptOutcome {
  swapped: { from: string; to: string }[];
  /** Exercises left as they were because nothing for that muscle fits. */
  unavailable: string[];
}

interface GymProfilePickerProps {
  active: GymProfileId;
  busy: boolean;
  outcome: AdaptOutcome | null;
  onSelect: (id: GymProfileId, equipment: Equipment[]) => void;
}

export function GymProfilePicker({
  active,
  busy,
  outcome,
  onSelect,
}: GymProfilePickerProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Equipment[]>([]);

  const editable = active !== 'gym';

  const startEditing = () => {
    setDraft(readEquipment(active));
    setEditing(true);
  };

  const saveEditing = () => {
    if (active === 'gym') return;
    saveEquipment(active, draft);
    setEditing(false);
    onSelect(active, draft);
  };

  return (
    <section className="mb-5" aria-labelledby="gym-profile-title">
      <div className="flex flex-wrap items-center gap-2">
        <span
          id="gym-profile-title"
          className="text-xs font-bold text-on-surface-variant"
        >
          {t('workout.gymWhere')}
        </span>
        <div role="radiogroup" aria-labelledby="gym-profile-title" className="flex gap-1.5">
          {GYM_PROFILE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active === id}
              disabled={busy}
              onClick={() => {
                setEditing(false);
                onSelect(id, readEquipment(id));
              }}
              className={`min-h-9 rounded-full px-3 text-xs font-bold transition-colors disabled:opacity-60 ${
                active === id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-high text-on-surface-variant hover:bg-primary/10'
              }`}
            >
              {t(`workout.gym_${id}`)}
            </button>
          ))}
        </div>
        {editable && !editing && (
          <button
            type="button"
            onClick={startEditing}
            aria-label={t('workout.gymEdit')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
          >
            <StitchIcon name="edit" size={16} />
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-3 rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-3">
          <p className="mb-2 text-xs font-bold text-on-surface">
            {t('workout.gymEquipmentAt', { place: t(`workout.gym_${active}`) })}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {EQUIPMENT.filter((e) => e !== 'other').map((equipment) => (
              <label
                key={equipment}
                className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-on-surface"
              >
                <input
                  type="checkbox"
                  checked={draft.includes(equipment)}
                  onChange={(e) =>
                    setDraft((current) =>
                      e.target.checked
                        ? [...current, equipment]
                        : current.filter((x) => x !== equipment),
                    )
                  }
                  className="h-5 w-5 accent-[var(--color-primary)]"
                />
                {t(`exercises.equipment_${equipment}`)}
              </label>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={saveEditing}
              className="min-h-10 rounded-lg bg-primary px-4 text-xs font-bold text-on-primary"
            >
              {t('workout.gymSave')}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-10 rounded-lg px-3 text-xs font-bold text-on-surface-variant hover:bg-surface-container-high"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      {outcome && active !== 'gym' && (
        <div className="mt-3 rounded-lg bg-surface-container-low p-3 text-xs text-on-surface">
          {outcome.swapped.length === 0 && outcome.unavailable.length === 0 ? (
            <p>{t('workout.gymNothingChanged')}</p>
          ) : (
            <>
              {outcome.swapped.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {outcome.swapped.map((s) => (
                    <li key={s.from} className="flex flex-wrap items-center gap-1.5">
                      <bdi className="text-on-surface-variant line-through">{s.from}</bdi>
                      <StitchIcon name="arrow_forward" size={12} className="flip-x" />
                      <bdi className="font-bold">{s.to}</bdi>
                    </li>
                  ))}
                </ul>
              )}
              {outcome.unavailable.length > 0 && (
                <p className="mt-2 text-warning">
                  {t('workout.gymNoSubstitute', {
                    names: outcome.unavailable.join(', '),
                  })}
                </p>
              )}
              <p className="mt-2 text-on-surface-variant">
                {t('workout.swapSessionOnly')}
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}

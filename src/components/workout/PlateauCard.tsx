import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StitchIcon } from '../common/StitchIcon';
import { workoutSessionService } from '../../services/workout-session.service';
import type { Plateau } from '../../types/workout-session.types';

/**
 * "Your bench hasn't moved in four weeks" — and then what to do about it.
 *
 * The trainer dashboard has flagged stuck lifts since round 13; the person
 * actually stuck never heard about it. The verdict is the history screen's own
 * ("stalled"), so the two cannot disagree, and every plateau comes with three
 * concrete ways out: a different rep range, a variation of the lift, or a
 * lighter week for that one exercise.
 *
 * Read-only on purpose. Changing the plan is the user's (or their trainer's)
 * decision; the swap itself is one tap away inside the workout.
 *
 * Renders nothing when nothing is stuck — the normal case.
 */
export function PlateauCard({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language.startsWith('he');
  const [plateaus, setPlateaus] = useState<Plateau[]>([]);

  useEffect(() => {
    let cancelled = false;
    workoutSessionService
      .getPlateaus(userId)
      .then((result) => !cancelled && setPlateaus(result.plateaus))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (plateaus.length === 0) return null;

  return (
    <section className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-5">
      <header className="mb-1 flex items-center gap-2">
        <StitchIcon name="trending_flat" size={18} />
        <h2 className="text-base font-extrabold tracking-tight text-on-surface">
          {t('workout.plateauTitle')}
        </h2>
      </header>
      <p className="mb-4 text-xs text-on-surface-variant">
        {t('workout.plateauSubtitle')}
      </p>

      <ul className="flex flex-col gap-4">
        {plateaus.map((p) => (
          <li
            key={p.exercise}
            className="rounded-lg border border-outline-variant/20 p-3"
          >
            <p className="text-sm font-extrabold text-on-surface">
              <bdi>{p.exercise}</bdi>
            </p>
            <p className="mb-3 text-xs text-on-surface-variant">
              {t('workout.plateauStuck', {
                count: p.weeksStalled,
                weight: p.bestSet.weight,
                reps: p.bestSet.reps,
              })}
            </p>

            <ol className="flex flex-col gap-2">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-black text-primary">
                  1
                </span>
                <span className="text-sm text-on-surface">
                  {t('workout.plateauRepRange', {
                    from: p.options.repRange.from,
                    to: p.options.repRange.to,
                    current: p.typicalReps,
                  })}
                </span>
              </li>

              {p.options.variations.length > 0 && (
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-black text-primary">
                    2
                  </span>
                  <span className="text-sm text-on-surface">
                    {t('workout.plateauVariation')}{' '}
                    {p.options.variations.map((v, i) => (
                      <span key={v.slug}>
                        {i > 0 && t('workout.plateauOr')}
                        <b>{isHebrew ? v.nameHe : v.nameEn}</b>
                      </span>
                    ))}
                  </span>
                </li>
              )}

              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-black text-primary">
                  {p.options.variations.length > 0 ? 3 : 2}
                </span>
                <span className="text-sm text-on-surface">
                  {t('workout.plateauDeload', {
                    weight: p.options.deload.to.weight,
                    sets: p.options.deload.to.sets,
                    fromWeight: p.options.deload.from.weight,
                    fromSets: p.options.deload.from.sets,
                  })}
                </span>
              </li>
            </ol>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-on-surface-variant">
        {t('workout.plateauFootnote')}
      </p>
    </section>
  );
}

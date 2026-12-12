import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StitchIcon } from '../common/StitchIcon';
import { muscleLabel } from './history/labels';
import { workoutSessionService } from '../../services/workout-session.service';
import type { MuscleGroup } from '../../types/exercise.types';
import type {
  MuscleVolume,
  MuscleVolumeSummary,
  VolumeStatus,
} from '../../types/workout-session.types';

/**
 * "Am I training enough back?" — answered with a body, not a table.
 *
 * Progress was measured per lift everywhere else in the app, so the question
 * of what is being neglected had no answer anywhere. The server counts weekly
 * working sets per muscle from the catalogue (a bench counts for the chest in
 * full and for the triceps at half); this draws them on a figure, front and
 * back, and lists them under it with the recommended range shaded.
 *
 * Nothing renders until there is at least one session in the window, so a new
 * account sees no card rather than a body painted "low" all over.
 */

const FILL: Record<VolumeStatus | 'none', string> = {
  none: 'var(--color-surface-container-highest)',
  low: 'var(--color-warning)',
  ok: 'var(--color-primary)',
  high: 'var(--color-tertiary)',
};

function statusOf(volume: MuscleVolume | undefined): VolumeStatus | 'none' {
  if (!volume || volume.setsPerWeek === 0) return 'none';
  return volume.status;
}

/** One stylised figure. Regions are plain shapes; the point is the colour. */
function BodyFigure({
  side,
  fillFor,
  label,
}: {
  side: 'front' | 'back';
  fillFor: (muscle: MuscleGroup) => string;
  label: string;
}) {
  const skin = 'var(--color-surface-container-high)';
  const region = (muscle: MuscleGroup) => ({
    fill: fillFor(muscle),
    stroke: 'var(--color-surface-container-lowest)',
    strokeWidth: 1.5,
    'data-muscle': muscle,
  });

  return (
    <figure className="flex flex-col items-center gap-1">
      <svg
        viewBox="0 0 120 250"
        className="h-56 w-auto"
        role="img"
        aria-label={label}
      >
        {/* Silhouette */}
        <circle cx="60" cy="20" r="14" fill={skin} />
        <rect x="53" y="32" width="14" height="10" rx="3" fill={skin} />

        {side === 'front' ? (
          <>
            <ellipse cx="34" cy="52" rx="11" ry="10" {...region('shoulders')} />
            <ellipse cx="86" cy="52" rx="11" ry="10" {...region('shoulders')} />
            <rect x="42" y="44" width="17" height="26" rx="6" {...region('chest')} />
            <rect x="61" y="44" width="17" height="26" rx="6" {...region('chest')} />
            <rect x="22" y="62" width="12" height="32" rx="6" {...region('biceps')} />
            <rect x="86" y="62" width="12" height="32" rx="6" {...region('biceps')} />
            <rect x="18" y="96" width="11" height="34" rx="5" {...region('forearms')} />
            <rect x="91" y="96" width="11" height="34" rx="5" {...region('forearms')} />
            <rect x="46" y="72" width="28" height="42" rx="6" {...region('core')} />
            <rect x="40" y="118" width="18" height="56" rx="8" {...region('quads')} />
            <rect x="62" y="118" width="18" height="56" rx="8" {...region('quads')} />
            <rect x="42" y="178" width="14" height="50" rx="6" fill={skin} />
            <rect x="64" y="178" width="14" height="50" rx="6" fill={skin} />
          </>
        ) : (
          <>
            <ellipse cx="34" cy="52" rx="11" ry="10" {...region('shoulders')} />
            <ellipse cx="86" cy="52" rx="11" ry="10" {...region('shoulders')} />
            <path d="M44 44 H76 L72 104 H48 Z" {...region('back')} />
            <rect x="22" y="62" width="12" height="32" rx="6" {...region('triceps')} />
            <rect x="86" y="62" width="12" height="32" rx="6" {...region('triceps')} />
            <rect x="18" y="96" width="11" height="34" rx="5" {...region('forearms')} />
            <rect x="91" y="96" width="11" height="34" rx="5" {...region('forearms')} />
            <rect x="42" y="106" width="36" height="22" rx="9" {...region('glutes')} />
            <rect x="40" y="130" width="18" height="46" rx="8" {...region('hamstrings')} />
            <rect x="62" y="130" width="18" height="46" rx="8" {...region('hamstrings')} />
            <rect x="42" y="180" width="14" height="46" rx="6" {...region('calves')} />
            <rect x="64" y="180" width="14" height="46" rx="6" {...region('calves')} />
          </>
        )}
      </svg>
      <figcaption className="text-[11px] font-bold text-on-surface-variant">
        {label}
      </figcaption>
    </figure>
  );
}

export function MuscleVolumeCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [days, setDays] = useState<7 | 28>(7);
  const [summary, setSummary] = useState<MuscleVolumeSummary | null>(null);
  const autoSwitched = useRef(false);

  useEffect(() => {
    let cancelled = false;
    workoutSessionService
      .getMuscleVolume(userId, days)
      .then((result) => {
        if (cancelled) return;
        // A quiet week opens on the month instead, once: "nothing this week"
        // painted over the whole body says less than the last four weeks do.
        if (result.sessions === 0 && days === 7 && !autoSwitched.current) {
          autoSwitched.current = true;
          setDays(28);
          return;
        }
        setSummary(result);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId, days]);

  // Nothing in four weeks: no card at all, rather than a body painted "low".
  if (!summary || (summary.sessions === 0 && summary.days === 28)) return null;

  const byMuscle = new Map(summary.muscles.map((m) => [m.muscle, m]));
  const fillFor = (muscle: MuscleGroup) => FILL[statusOf(byMuscle.get(muscle))];
  const scale = Math.max(
    25,
    ...summary.muscles.map((m) => Math.max(m.setsPerWeek, m.range.max)),
  );

  return (
    <section className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-5">
      <header className="mb-1 flex items-center gap-2">
        <StitchIcon name="monitoring" size={18} />
        <h2 className="flex-1 text-base font-extrabold tracking-tight text-on-surface">
          {t('workout.volumeTitle')}
        </h2>
        <div
          role="radiogroup"
          aria-label={t('workout.volumeWindow')}
          className="flex rounded-full bg-surface-container-high p-0.5"
        >
          {([7, 28] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={days === value}
              onClick={() => setDays(value)}
              className={`min-h-8 rounded-full px-3 text-xs font-bold ${
                days === value
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant'
              }`}
            >
              {t(value === 7 ? 'workout.volumeWeek' : 'workout.volumeMonth')}
            </button>
          ))}
        </div>
      </header>
      <p className="mb-4 text-xs text-on-surface-variant">
        {t('workout.volumeSubtitle')}
      </p>

      <div className="flex justify-center gap-6">
        <BodyFigure side="front" fillFor={fillFor} label={t('workout.volumeFront')} />
        <BodyFigure side="back" fillFor={fillFor} label={t('workout.volumeBack')} />
      </div>

      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] font-bold text-on-surface-variant">
        {(['low', 'ok', 'high'] as const).map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: FILL[status] }}
            />
            {t(`workout.volumeStatus_${status}`)}
          </li>
        ))}
      </ul>

      <ul className="mt-4 flex flex-col gap-2.5">
        {summary.muscles.map((m) => (
          <li
            key={m.muscle}
            className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-2"
          >
            <span className="truncate text-xs font-bold text-on-surface">
              {muscleLabel(t, m.muscle)}
            </span>
            {/* The track is the scale; the shaded band is the recommended
                range; the bar is this muscle's week. */}
            <span className="relative h-2.5 rounded-full bg-surface-container-high">
              <span
                className="absolute inset-y-0 rounded-full bg-primary/15"
                style={{
                  insetInlineStart: `${(m.range.min / scale) * 100}%`,
                  width: `${((m.range.max - m.range.min) / scale) * 100}%`,
                }}
              />
              <span
                className="absolute inset-y-0 start-0 rounded-full"
                style={{
                  width: `${Math.min(100, (m.setsPerWeek / scale) * 100)}%`,
                  background: FILL[statusOf(m)],
                }}
              />
            </span>
            <span className="text-end text-xs font-extrabold tabular-nums text-on-surface">
              <bdi>{m.setsPerWeek}</bdi>
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-on-surface-variant">
        {t('workout.volumeFootnote')}
        {summary.unmatchedSets > 0 &&
          ' ' + t('workout.volumeUnmatched', { count: summary.unmatchedSets })}
      </p>
    </section>
  );
}

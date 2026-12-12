import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StitchIcon } from '../common/StitchIcon';
import { QUESTIONS, isComplete, suggestsLightDay } from './readiness';
import type { Readiness } from '../../types/workout-session.types';

/**
 * Three one-tap questions before the first set: sleep, soreness, energy.
 *
 * Optional all the way: "skip" folds it away and nothing is sent, which the
 * server reads as "not reported", never as a low score. Answered, it is saved
 * with the session and feeds the fatigue signal a lot faster than RPE does.
 * A low score offers a lighter version of today — offers, because the person
 * at the rack knows things a five-point scale does not.
 */


interface ReadinessCheckProps {
  value: Partial<Readiness>;
  /**
   * One answer at a time, not the whole object: three quick taps would
   * otherwise each build on the same stale value and only the last survive.
   */
  onAnswer: (question: keyof Readiness, answer: number) => void;
  onSkip: () => void;
  onLightDay: () => void;
  lightApplied: boolean;
}

export function ReadinessCheck({
  value,
  onAnswer,
  onSkip,
  onLightDay,
  lightApplied,
}: ReadinessCheckProps) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const complete = isComplete(value);

  // Folds itself away once fully answered, unless the answers call for the
  // light-day offer. Keyed on the answers, so reopening it to look does not
  // fold it straight back.
  const low = complete && suggestsLightDay(value);
  const answers = `${value.sleep}|${value.soreness}|${value.energy}`;
  const lastAnswers = useRef(answers);
  useEffect(() => {
    if (answers === lastAnswers.current) return;
    lastAnswers.current = answers;
    if (complete && !low) setCollapsed(true);
  }, [answers, complete, low]);

  if (collapsed && complete) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface-container-high px-3 text-xs font-bold text-on-surface-variant"
      >
        <StitchIcon name="check_circle" size={14} />
        {t('workout.readinessSaved')}
      </button>
    );
  }

  return (
    <section
      aria-labelledby="readiness-title"
      className="mb-5 rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-4"
    >
      <header className="mb-3 flex items-center gap-2">
        <StitchIcon name="bedtime" size={18} />
        <h2
          id="readiness-title"
          className="flex-1 text-sm font-extrabold text-on-surface"
        >
          {t('workout.readinessTitle')}
        </h2>
        <button
          type="button"
          onClick={onSkip}
          className="min-h-9 rounded-lg px-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container-high"
        >
          {t('workout.readinessSkip')}
        </button>
      </header>

      <div className="flex flex-col gap-3">
        {QUESTIONS.map((q) => (
          <div key={q} role="radiogroup" aria-label={t(`workout.readiness_${q}`)}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
              <span className="font-bold text-on-surface">
                {t(`workout.readiness_${q}`)}
              </span>
              <span className="text-on-surface-variant">
                {t(`workout.readiness_${q}_low`)} · {t(`workout.readiness_${q}_high`)}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={value[q] === n}
                  aria-label={`${t(`workout.readiness_${q}`)} ${n}`}
                  onClick={() => onAnswer(q, n)}
                  className={`h-11 rounded-lg text-sm font-extrabold transition-colors ${
                    value[q] === n
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-high text-on-surface-variant hover:bg-primary/10'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {low && (
        <div className="mt-4 rounded-lg bg-warning-container p-3 text-sm text-on-surface">
          <p className="mb-2 font-bold">{t('workout.readinessLow')}</p>
          {lightApplied ? (
            <p className="flex items-center gap-1.5 text-xs font-bold">
              <StitchIcon name="check" size={14} />
              {t('workout.readinessLightApplied')}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onLightDay}
                className="min-h-10 rounded-lg bg-primary px-3 text-xs font-bold text-on-primary"
              >
                {t('workout.readinessLightAction')}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="min-h-10 rounded-lg px-3 text-xs font-bold text-on-surface-variant hover:bg-surface-container-high"
              >
                {t('workout.readinessKeepPlan')}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

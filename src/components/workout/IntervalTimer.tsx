import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Haptics } from '@capacitor/haptics';
import { App as CapacitorApp } from '@capacitor/app';

import { StitchIcon } from '../common/StitchIcon';
import { isNativeApp } from '../../config/platform';
import { useChime } from '../../hooks/useChime';
import { useWakeLock } from '../../hooks/useWakeLock';
import {
  armTimerAlarms,
  disarmTimerAlarms,
  requestNotificationPermission,
} from '../../services/rest-alarm';
import {
  DEFAULT_CONFIG,
  TABATA,
  phaseAt,
  phaseBoundaries,
  timerPhases,
  totalSeconds,
  type Phase,
  type TimerConfig,
  type TimerMode,
} from './timerSchedule';

/**
 * EMOM, AMRAP, work/rest intervals and Tabata.
 *
 * The rest of the app is built around sets and reps; a conditioning block had
 * to be timed in another app. This is a timer only — nothing here is written
 * to the log.
 *
 * Time is "elapsed since start, minus time spent paused", recomputed on every
 * tick, so a phone that locked mid-round wakes on the right phase. While the
 * screen is off in the app, every phase change still ahead is scheduled as a
 * local notification, and cancelled again when the app comes back.
 */

const MODES: TimerMode[] = ['emom', 'amrap', 'intervals', 'tabata'];
const CONFIG_KEY = 'fitai-interval-timer';

function readConfig(): TimerConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<TimerConfig>) : {};
    const merged = { ...DEFAULT_CONFIG, ...parsed };
    return MODES.includes(merged.mode) ? merged : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-bold text-on-surface-variant">{label}</span>
      <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center rounded-[var(--radius-control)] bg-surface-container-high">
        <button
          type="button"
          aria-label={`${label} −`}
          onClick={() => onChange(Math.max(min, value - step))}
          className="h-11 text-lg font-bold text-primary"
        >
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
          }}
          className="h-11 w-full bg-transparent text-center text-base font-extrabold tabular-nums text-on-surface outline-none"
        />
        <button
          type="button"
          aria-label={`${label} +`}
          onClick={() => onChange(Math.min(max, value + step))}
          className="h-11 text-lg font-bold text-primary"
        >
          +
        </button>
      </div>
    </label>
  );
}

type RunState =
  | { status: 'idle' }
  | { status: 'running'; startedAt: number; pausedMs: number }
  | { status: 'paused'; startedAt: number; pausedMs: number; pausedAt: number }
  | { status: 'done' };

export function IntervalTimer() {
  const { t } = useTranslation();
  useWakeLock();

  const [config, setConfig] = useState<TimerConfig>(readConfig);
  const [run, setRun] = useState<RunState>({ status: 'idle' });
  const [now, setNow] = useState(() => Date.now());
  const [amrapRounds, setAmrapRounds] = useState(0);
  const { unlock, play } = useChime(true);

  const phases = useMemo(() => timerPhases(config), [config]);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Not remembered next time; this time still works.
    }
  }, [config]);

  const elapsed =
    run.status === 'running'
      ? now - run.startedAt - run.pausedMs
      : run.status === 'paused'
        ? run.pausedAt - run.startedAt - run.pausedMs
        : 0;
  const position = phaseAt(phases, elapsed);

  // Tick while running. 250ms so the second turns over on time.
  useEffect(() => {
    if (run.status !== 'running') return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [run.status]);

  // Chime and buzz on every phase change; finish when the last one ends.
  const lastIndex = useRef(0);
  useEffect(() => {
    if (run.status !== 'running') {
      lastIndex.current = 0;
      return;
    }
    if (position.done) {
      play();
      if (isNativeApp) void Haptics.vibrate({ duration: 800 }).catch(() => {});
      setRun({ status: 'done' });
      return;
    }
    if (position.index !== lastIndex.current) {
      lastIndex.current = position.index;
      play();
      if (isNativeApp) void Haptics.vibrate({ duration: 400 }).catch(() => {});
    }
  }, [position.index, position.done, run.status, play]);

  // Screen off in the app: schedule what is still ahead; back on: cancel it.
  const runRef = useRef(run);
  runRef.current = run;
  const phasesRef = useRef(phases);
  phasesRef.current = phases;
  const labelRef = useRef<(p: Phase | null) => string>(() => '');
  labelRef.current = (p) =>
    p ? t(`workout.timerPhase_${p.kind}`) : t('workout.timerDone');

  useEffect(() => {
    if (!isNativeApp) return;
    const pause = CapacitorApp.addListener('pause', () => {
      const current = runRef.current;
      if (current.status !== 'running') return;
      const startedAt = current.startedAt + current.pausedMs;
      void armTimerAlarms(
        phaseBoundaries(phasesRef.current, startedAt).map(({ at, next }) => ({
          at,
          title: t('workout.timerTitle'),
          body: labelRef.current(next),
        })),
      );
    });
    const resume = CapacitorApp.addListener('resume', () => {
      void disarmTimerAlarms();
    });
    return () => {
      void pause.then((h) => h.remove());
      void resume.then((h) => h.remove());
      void disarmTimerAlarms();
    };
  }, [t]);

  const start = useCallback(() => {
    unlock();
    if (isNativeApp) void requestNotificationPermission();
    setAmrapRounds(0);
    const at = Date.now();
    setNow(at);
    setRun({ status: 'running', startedAt: at, pausedMs: 0 });
  }, [unlock]);

  const togglePause = useCallback(() => {
    setRun((current) => {
      if (current.status === 'running') {
        return { ...current, status: 'paused', pausedAt: Date.now() };
      }
      if (current.status === 'paused') {
        const at = Date.now();
        setNow(at);
        return {
          status: 'running',
          startedAt: current.startedAt,
          pausedMs: current.pausedMs + (at - current.pausedAt),
        };
      }
      return current;
    });
  }, []);

  const reset = useCallback(() => {
    setRun({ status: 'idle' });
    void disarmTimerAlarms();
  }, []);

  const patch = (next: Partial<TimerConfig>) =>
    setConfig((current) => ({ ...current, ...next }));

  const workRounds = phases.filter((p) => p.kind === 'work').length;

  // ─── setup ────────────────────────────────────────────────────

  if (run.status === 'idle') {
    return (
      <div className="flex flex-col gap-5">
        <div role="radiogroup" aria-label={t('workout.timerMode')} className="grid grid-cols-4 gap-1 rounded-full bg-surface-container-high p-1">
          {MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={config.mode === mode}
              onClick={() => patch({ mode })}
              className={`min-h-10 rounded-full text-xs font-extrabold ${
                config.mode === mode ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
              }`}
            >
              {t(`workout.timerMode_${mode}`)}
            </button>
          ))}
        </div>

        <p className="text-sm text-on-surface-variant">
          {t(`workout.timerHelp_${config.mode}`, TABATA)}
        </p>

        {(config.mode === 'emom' || config.mode === 'amrap') && (
          <NumberField
            label={t('workout.timerMinutes')}
            value={config.minutes}
            min={1}
            max={120}
            onChange={(minutes) => patch({ minutes })}
          />
        )}

        {config.mode === 'intervals' && (
          <div className="grid grid-cols-3 gap-2">
            <NumberField label={t('workout.timerWork')} value={config.work} min={5} max={3600} step={5} onChange={(work) => patch({ work })} />
            <NumberField label={t('workout.timerRest')} value={config.rest} min={0} max={3600} step={5} onChange={(rest) => patch({ rest })} />
            <NumberField label={t('workout.timerRounds')} value={config.rounds} min={1} max={100} onChange={(rounds) => patch({ rounds })} />
          </div>
        )}

        <p className="text-xs font-bold text-on-surface-variant">
          {t('workout.timerTotal', { time: clock(totalSeconds(phases)) })}
        </p>

        <button
          type="button"
          onClick={start}
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary-gradient text-base font-extrabold text-white shadow-lg shadow-primary/20"
        >
          <StitchIcon name="play_arrow" size={20} />
          {t('workout.timerStart')}
        </button>
        <p className="text-[11px] text-on-surface-variant">{t('workout.timerNotLogged')}</p>
      </div>
    );
  }

  // ─── finished ─────────────────────────────────────────────────

  if (run.status === 'done') {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <StitchIcon name="check_circle" size={48} className="text-success" />
        <p className="text-xl font-extrabold text-on-surface">{t('workout.timerDone')}</p>
        {config.mode === 'amrap' && amrapRounds > 0 && (
          <p className="text-sm text-on-surface-variant">
            {t('workout.timerAmrapResult', { count: amrapRounds })}
          </p>
        )}
        <button
          type="button"
          onClick={reset}
          className="min-h-12 rounded-xl bg-primary px-6 text-sm font-bold text-on-primary"
        >
          {t('workout.timerAgain')}
        </button>
      </div>
    );
  }

  // ─── running / paused ─────────────────────────────────────────

  const { phase, remaining } = position;
  const tone =
    phase.kind === 'work'
      ? 'bg-primary text-on-primary'
      : phase.kind === 'rest'
        ? 'bg-secondary text-on-secondary'
        : 'bg-surface-container-high text-on-surface';

  return (
    <div className="flex flex-col gap-4">
      <div
        className={`flex flex-col items-center gap-1 rounded-2xl px-4 py-10 transition-colors ${tone}`}
        role="timer"
        aria-live="off"
      >
        <span className="text-sm font-extrabold uppercase tracking-widest" aria-live="polite">
          {t(`workout.timerPhase_${phase.kind}`)}
        </span>
        <span className="text-7xl font-black tabular-nums leading-none">
          <bdi>{clock(remaining)}</bdi>
        </span>
        {phase.round > 0 && config.mode !== 'amrap' && (
          <span className="mt-2 text-sm font-bold opacity-90">
            {t('workout.timerRound', { round: phase.round, total: workRounds })}
          </span>
        )}
        {run.status === 'paused' && (
          <span className="mt-2 rounded-full bg-black/20 px-3 py-1 text-xs font-bold">
            {t('workout.timerPaused')}
          </span>
        )}
      </div>

      {config.mode === 'amrap' && phase.kind === 'work' && (
        <button
          type="button"
          onClick={() => setAmrapRounds((n) => n + 1)}
          className="min-h-16 rounded-xl border-2 border-primary text-lg font-extrabold text-primary"
        >
          {t('workout.timerAmrapTap', { count: amrapRounds })}
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={togglePause}
          className="min-h-12 rounded-xl bg-surface-container-high text-sm font-bold text-on-surface"
        >
          {run.status === 'paused' ? t('workout.timerResume') : t('workout.timerPause')}
        </button>
        <button
          type="button"
          onClick={reset}
          className="min-h-12 rounded-xl text-sm font-bold text-error hover:bg-error/10"
        >
          {t('workout.timerStop')}
        </button>
      </div>
    </div>
  );
}

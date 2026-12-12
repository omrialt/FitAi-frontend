import type { Exercise, MuscleGroup } from './exercise.types';

/**
 * Workout sessions — what the user actually performed, as opposed to what the
 * training plan prescribed.
 *
 * `planId` is optional because an unplanned workout is still a workout, and
 * `planTitle` / `dayName` are denormalised on the server so a deleted plan does
 * not turn the training log into rows of "(unknown)".
 */

/** One reduction inside a drop set. No RPE — the whole sequence shares one. */
export interface PerformedDrop {
  reps: number;
  weight: number;
}

export interface PerformedSet {
  reps: number;
  weight: number;
  /** Rate of perceived exertion, 1–10. */
  rpe?: number;
  /**
   * Reductions taken without rest after the set above. `reps` and `weight`
   * stay the **top** portion.
   *
   * The server counts drops toward volume and excludes them from every
   * strength figure — personal bests, the strength curve's estimated 1RM, and
   * the working weight the overload coach reads — because a drop happens
   * pre-fatigued and is not evidence of strength at its own weight.
   */
  drops?: PerformedDrop[];
}

export interface SessionExercise {
  name: string;
  muscleGroup?: string;
  notes?: string;
  sets: PerformedSet[];
}

export interface WorkoutSession {
  _id: string;
  userId: string;
  planId?: string | null;
  planTitle?: string;
  dayName?: string;
  performedAt: string;
  durationMinutes?: number;
  notes?: string;
  exercises: SessionExercise[];
  source: 'app' | 'migration' | 'import';
  createdAt: string;
  updatedAt: string;
}

/** The pre-workout check-in, each 1–5. `soreness` 5 = very sore. */
export interface Readiness {
  sleep: number;
  soreness: number;
  energy: number;
}

export interface CreateWorkoutSessionDto {
  /**
   * Idempotency key minted before the first send attempt. Set for anything
   * that went through the offline queue; resending it is a no-op server-side.
   */
  clientId?: string;
  planId?: string;
  planTitle?: string;
  dayName?: string;
  /** ISO string. Defaults to now on the server when omitted. */
  performedAt?: string;
  durationMinutes?: number;
  notes?: string;
  exercises: SessionExercise[];
  readiness?: Readiness;
}

export interface ListWorkoutSessionsQuery {
  from?: string;
  to?: string;
  /** Only sessions logged against this plan. */
  planId?: string;
  /**
   * Only sessions logged under this day's name — what the logger asks for to
   * find the last time the open day was trained. A name and not an index,
   * because reordering the plan's days must not repoint the query at another
   * workout.
   */
  dayName?: string;
  /** Free text over the workout's name, notes, exercises and muscles — not the plan. */
  search?: string;
  /** Only sessions logged under this plan title (exact, any case). */
  planTitle?: string;
  /** Only sessions containing this exercise (exact name, any case). */
  exercise?: string;
  /** Only sessions that trained this muscle group. */
  muscleGroup?: string;
  /** Up to 500. */
  limit?: number;
}

/** One exercise's best set, ranked by estimated one-rep max. */
export interface PersonalBest {
  exercise: string;
  weight: number;
  reps: number;
  estimatedOneRepMax: number;
  achievedAt: string;
}

export interface StreakSummary {
  /** Consecutive weeks containing at least one workout. */
  currentWeeks: number;
  longestWeeks: number;
  totalWorkoutDays: number;
  lastWorkoutAt: string | null;
}

export interface AdherenceSummary {
  planned: number;
  completed: number;
  /** `null` when there is no active plan to be adherent to. */
  percent: number | null;
  windowDays: number;
}

export interface WorkoutStats {
  streak: StreakSummary;
  adherence: AdherenceSummary;
  personalBests: PersonalBest[];
}

/** One session's best effort on one exercise — a point on the strength curve. */
export interface ExerciseHistoryPoint {
  /** ISO day (YYYY-MM-DD), not a timestamp: the x-axis is the calendar. */
  date: string;
  weight: number;
  reps: number;
  estimatedOneRepMax: number;
  /** Weight x reps across every set of that exercise that day. */
  volume: number;
  sets: number;
  /** True on the day this became the best estimated 1RM to date. */
  isPersonalBest: boolean;
}

export interface ExerciseHistory {
  exercise: string;
  points: ExerciseHistoryPoint[];
  /** Every exercise the user has ever logged, for the picker. */
  availableExercises: string[];
}

export type FatigueLevel = 'insufficient' | 'ok' | 'watch' | 'deload';

/**
 * Whether the recent training block looks like accumulating fatigue.
 *
 * `insufficient` is a first-class answer, not an error: without a baseline
 * there is nothing to compare against, and a verdict invented from three
 * sessions is how a signal like this loses trust on first contact.
 */
export interface FatigueSignal {
  level: FatigueLevel;
  reasons: (
    | 'volume_dropping'
    | 'effort_climbing'
    | 'frequency_dropping'
    | 'load_stalled'
    | 'readiness_dropping'
  )[];
  volumeChangePercent: number | null;
  recentRpe: number | null;
  baselineRpe: number | null;
  recentSessions: number;
  baselineSessions: number;
}

// ─── progression ──────────────────────────────────────────────

export type OverloadAction = 'add_weight' | 'add_reps' | 'hold';

export type OverloadReason =
  | 'range_topped'
  | 'range_not_topped'
  | 'effort_high'
  | 'deloading';

/**
 * What to do next session for one exercise.
 *
 * Computed by the server from the log — there is no AI in this, which is why
 * it works offline, costs nothing and gives the same answer twice.
 */
export interface OverloadSuggestion {
  exercise: string;
  /** ISO day of the last session containing it. */
  lastPerformedAt: string;
  lastTopSet: { weight: number; reps: number; sets: number };
  /** Inferred from what the user actually does, not prescribed. */
  repRange: { min: number; max: number };
  action: OverloadAction;
  reason: OverloadReason;
  suggested: { weight: number; reps: number; sets: number };
  /** 0 for bodyweight lifts, where reps are the only axis. */
  incrementKg: number;
  equipment: string | null;
  lastRpe: number | null;
}

export interface OverloadPlan {
  suggestions: OverloadSuggestion[];
  /** When true every suggestion is `hold`, so the two cards cannot disagree. */
  deloadRecommended: boolean;
}

export interface DeloadExercise {
  exercise: string;
  from: { weight: number; sets: number; reps: number };
  to: { weight: number; sets: number; reps: number };
}

/**
 * What backing off would look like, in kilos and sets.
 *
 * `recommended` is false for `watch` — the numbers are offered, nothing
 * insists. An empty `exercises` list with `level: 'insufficient'` means the
 * log cannot support a verdict yet, which is not the same as "you are fine".
 */
export interface DeloadPrescription {
  recommended: boolean;
  level: FatigueLevel;
  reasons: FatigueSignal['reasons'];
  loadPercent: number;
  volumePercent: number;
  durationDays: number;
  exercises: DeloadExercise[];
}

// ─── insights by workout type / exercise type ────────────────

export type ExerciseTrend = 'new' | 'improving' | 'stalled' | 'declining';

/** How one exercise has moved across the sessions it appears in. */
export interface ExerciseProgress {
  name: string;
  muscleGroup: string | null;
  sessions: number;
  firstE1rm: number;
  bestE1rm: number;
  lastE1rm: number;
  /** Last against first, in percent. `null` with a single session. */
  changePercent: number | null;
  /**
   * Judged on the recent run, not first-vs-last: a lift that climbed for two
   * months and then sat still for three sessions is `stalled` now.
   */
  trend: ExerciseTrend;
  /** ISO day. */
  lastPerformedAt: string;
  bestSet: { weight: number; reps: number };
}

/**
 * One workout type — a session's `dayName` — summarised across every time
 * it was performed.
 */
export interface WorkoutTypeInsight {
  /** `null` groups the sessions logged without a day name. */
  dayName: string | null;
  planTitles: string[];
  sessions: number;
  firstPerformedAt: string;
  lastPerformedAt: string;
  perWeek: number;
  avgDurationMinutes: number | null;
  avgVolume: number;
  lastVolume: number;
  /** Recent half against the earlier half; `null` with one session. */
  volumeTrendPercent: number | null;
  avgRpe: number | null;
  exercises: ExerciseProgress[];
  mostImproved: string | null;
  stalled: string[];
}

export interface WorkoutTypesSummary {
  types: WorkoutTypeInsight[];
}

export interface ExerciseComparisonPoint {
  /** ISO day. */
  date: string;
  estimatedOneRepMax: number;
  weight: number;
  reps: number;
  volume: number;
}

export interface ComparedExercise extends ExerciseProgress {
  points: ExerciseComparisonPoint[];
}

export interface ExerciseComparison {
  muscleGroup: string | null;
  availableMuscleGroups: string[];
  exercises: ComparedExercise[];
}

/** GET /workout-sessions/:id/summary — what one session amounts to. */
export interface WorkoutSessionSummary {
  performedAt: string;
  dayName?: string;
  planTitle?: string;
  durationMinutes?: number;
  totalSets: number;
  totalReps: number;
  /** Drops included. */
  volumeKg: number;
  topSet: { exercise: string; weight: number; reps: number } | null;
  /** Personal bests this session broke, best first. */
  records: {
    exercise: string;
    weight: number;
    reps: number;
    estimatedOneRepMax: number;
    previousBest: number;
  }[];
}

// ─── training balance ─────────────────────────────────────────

export type VolumeStatus = 'low' | 'ok' | 'high';

export interface MuscleVolume {
  muscle: MuscleGroup;
  /** Working sets per week; secondary muscles count half. */
  setsPerWeek: number;
  range: { min: number; max: number };
  status: VolumeStatus;
}

export interface MuscleVolumeSummary {
  days: number;
  sessions: number;
  muscles: MuscleVolume[];
  unmatchedSets: number;
}

export interface Plateau {
  exercise: string;
  weeksStalled: number;
  sessions: number;
  bestSet: { weight: number; reps: number };
  bestE1rm: number;
  typicalReps: number;
  options: {
    repRange: { from: number; to: number };
    variations: Pick<Exercise, 'slug' | 'nameEn' | 'nameHe' | 'equipment'>[];
    deload: {
      from: { weight: number; sets: number };
      to: { weight: number; sets: number };
      durationDays: number;
    };
  };
}

export interface PlateauSummary {
  plateaus: Plateau[];
}

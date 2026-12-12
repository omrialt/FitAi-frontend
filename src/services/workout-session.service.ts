/**
 * Workout Session API Service
 *
 * The training log lives in its own collection rather than inside the plan
 * document, so these calls are independent of whether the plan still exists.
 */

import api from './api';
import type {
  CreateWorkoutSessionDto,
  ExerciseComparison,
  ExerciseHistory,
  FatigueSignal,
  ListWorkoutSessionsQuery,
  WorkoutSession,
  WorkoutSessionSummary,
  WorkoutStats,
  WorkoutTypesSummary,
  OverloadPlan,
  DeloadPrescription,
  MuscleVolumeSummary,
  PlateauSummary,
} from '../types/workout-session.types';

export const workoutSessionService = {
  /** Log a completed workout. The server files it against the caller. */
  create: async (data: CreateWorkoutSessionDto): Promise<WorkoutSession> => {
    const response = await api.post('/workout-sessions', data);
    return response.data.data;
  },

  /** Totals and personal bests broken by one session (share card). */
  getSummary: async (id: string): Promise<WorkoutSessionSummary> => {
    const response = await api.get(`/workout-sessions/${id}/summary`);
    return response.data.data ?? response.data;
  },

  /**
   * A user's log, newest first. A trainer with an accepted connection may pass
   * their client's id here; anyone else gets 403.
   */
  getByUserId: async (
    userId: string,
    query: ListWorkoutSessionsQuery = {},
  ): Promise<WorkoutSession[]> => {
    const response = await api.get(`/workout-sessions/user/${userId}`, {
      params: query,
    });
    return response.data.data;
  },

  /**
   * Personal bests, streak and adherence. `days` sets the adherence window
   * only — streaks and bests are all-time.
   */
  getStats: async (userId: string, days = 30): Promise<WorkoutStats> => {
    const response = await api.get(`/workout-sessions/user/${userId}/stats`, {
      params: { days },
    });
    return response.data.data;
  },

  /**
   * One exercise's progression, one point per day trained. Omitting `name`
   * asks the server for the exercise trained most often, so the chart opens on
   * something real instead of an empty picker.
   *
   * `days` bounds the curve only — `availableExercises` always covers the
   * whole log, so narrowing the window never hides the exercise being viewed.
   */
  getExerciseHistory: async (
    userId: string,
    params: { name?: string; days?: number } = {},
  ): Promise<ExerciseHistory> => {
    const response = await api.get(
      `/workout-sessions/user/${userId}/exercise-history`,
      { params },
    );
    return response.data.data;
  },

  /** Whether the recent block looks like accumulating fatigue. */
  getFatigue: async (userId: string): Promise<FatigueSignal> => {
    const response = await api.get(
      `/workout-sessions/user/${userId}/fatigue`,
    );
    return response.data.data;
  },

  /**
   * What to do next session, per exercise, from the real log.
   *
   * Omitting `exercise` returns every lift with enough history, which is what
   * the trainings page wants; the session screen passes a name.
   */
  getOverload: async (
    userId: string,
    params: { exercise?: string; limit?: number } = {},
  ): Promise<OverloadPlan> => {
    const response = await api.get(
      `/workout-sessions/user/${userId}/overload`,
      { params },
    );
    return response.data.data;
  },

  /**
   * What backing off would look like, in kilos and sets.
   *
   * Always 200 — "you do not need one" is the answer most of the time and is
   * not a missing resource. Read `recommended`.
   */
  getDeload: async (userId: string): Promise<DeloadPrescription> => {
    const response = await api.get(`/workout-sessions/user/${userId}/deload`);
    return response.data.data;
  },

  /**
   * Every workout type the user has logged (a session's `dayName`), with
   * frequency, volume trend and which lifts in it are moving or stuck.
   */
  getWorkoutTypes: async (userId: string): Promise<WorkoutTypesSummary> => {
    const response = await api.get(
      `/workout-sessions/user/${userId}/workout-types`,
    );
    return response.data.data;
  },

  /**
   * Every exercise in one muscle group side by side. Omitting `muscleGroup`
   * asks for the group with the most exercises in it.
   */
  getExerciseComparison: async (
    userId: string,
    params: { muscleGroup?: string; days?: number } = {},
  ): Promise<ExerciseComparison> => {
    const response = await api.get(
      `/workout-sessions/user/${userId}/exercise-comparison`,
      { params },
    );
    return response.data.data;
  },

  /** Working sets per muscle per week, over the last 7 or 28 days. */
  getMuscleVolume: async (
    userId: string,
    days: 7 | 28 = 7,
  ): Promise<MuscleVolumeSummary> => {
    const response = await api.get(
      `/workout-sessions/user/${userId}/muscle-volume`,
      { params: { days } },
    );
    return response.data.data;
  },

  /** Lifts that stopped moving, each with three ways out. Empty is normal. */
  getPlateaus: async (userId: string): Promise<PlateauSummary> => {
    const response = await api.get(`/workout-sessions/user/${userId}/plateaus`);
    return response.data.data;
  },

  getById: async (id: string): Promise<WorkoutSession> => {
    const response = await api.get(`/workout-sessions/${id}`);
    return response.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/workout-sessions/${id}`);
  },
};

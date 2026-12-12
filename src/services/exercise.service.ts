/**
 * Exercise catalogue API.
 *
 * Read-only by design — the catalogue ships with the app and is seeded from
 * the server repo, so there is nothing here to create or edit.
 */

import api from './api';
import type {
  AdaptedExercise,
  Equipment,
  Exercise,
  ExerciseSearchQuery,
  ExerciseSubstitutes,
} from '../types/exercise.types';

export const exerciseService = {
  /** Search by name in either language, or by alias. */
  search: async (query: ExerciseSearchQuery = {}): Promise<Exercise[]> => {
    const response = await api.get('/exercises', { params: query });
    return response.data.data;
  },

  getBySlug: async (slug: string): Promise<Exercise> => {
    const response = await api.get(`/exercises/${slug}`);
    return response.data.data;
  },

  /**
   * Substitutes for a plan's free-text exercise name, in one round trip.
   *
   * Used from the session screen, where the phone is on a bench between sets
   * and a second request to resolve the name first would be felt.
   */
  substitutes: async (
    name: string,
    equipment?: string,
  ): Promise<ExerciseSubstitutes> => {
    const response = await api.get('/exercises/substitutes', {
      params: equipment ? { name, equipment } : { name },
    });
    return response.data.data;
  },

  /**
   * Catalogue slugs for several free-text names, `null` where unrecognised.
   * Exact names and aliases only, like `substitutes` — two names are the same
   * exercise only if the catalogue says so.
   */
  resolve: async (names: string[]): Promise<Record<string, string | null>> => {
    const response = await api.get('/exercises/resolve', {
      params: { names },
      // `names=a&names=b`, which is what the server's DTO reads — not axios's
      // default `names[]=a`.
      paramsSerializer: { indexes: null },
    });
    return response.data.data;
  },

  /**
   * Other exercises for the same primary muscle — the query the catalogue was
   * built to make possible.
   */
  alternatives: async (slug: string, limit?: number): Promise<Exercise[]> => {
    const response = await api.get(`/exercises/${slug}/alternatives`, {
      params: limit ? { limit } : {},
    });
    return response.data.data;
  },

  /** A workout rewritten for the equipment at hand; one decision per name. */
  adapt: async (
    names: string[],
    equipment: Equipment[],
  ): Promise<AdaptedExercise[]> => {
    const response = await api.post('/exercises/adapt', { names, equipment });
    return response.data.data;
  },
};

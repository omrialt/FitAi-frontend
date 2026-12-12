import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { MuscleVolumeCard } from './MuscleVolumeCard';
import { PlateauCard } from './PlateauCard';
import { workoutSessionService } from '../../services/workout-session.service';
import type {
  MuscleVolumeSummary,
  Plateau,
} from '../../types/workout-session.types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      vars ? `${key}:${JSON.stringify(vars)}` : key,
    i18n: { language: 'he' },
  }),
}));

vi.mock('../../services/workout-session.service', () => ({
  workoutSessionService: { getMuscleVolume: vi.fn(), getPlateaus: vi.fn() },
}));

const volume = (over: Partial<MuscleVolumeSummary> = {}): MuscleVolumeSummary => ({
  days: 7,
  sessions: 3,
  unmatchedSets: 0,
  muscles: [
    { muscle: 'chest', setsPerWeek: 7, range: { min: 10, max: 20 }, status: 'low' },
    { muscle: 'back', setsPerWeek: 12, range: { min: 10, max: 20 }, status: 'ok' },
    { muscle: 'quads', setsPerWeek: 24, range: { min: 10, max: 20 }, status: 'high' },
  ],
  ...over,
});

describe('MuscleVolumeCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('paints each muscle by its status and lists the weekly sets', async () => {
    vi.mocked(workoutSessionService.getMuscleVolume).mockResolvedValue(volume());
    const { container } = render(<MuscleVolumeCard userId="u1" />);

    await screen.findByText('workout.volumeTitle');
    const chest = container.querySelector('[data-muscle="chest"]');
    const back = container.querySelector('[data-muscle="back"]');
    expect(chest?.getAttribute('fill')).toBe('var(--color-warning)');
    expect(back?.getAttribute('fill')).toBe('var(--color-primary)');
    expect(screen.getByText('24')).toBeInTheDocument();
  });

  it('asks for four weeks when switched', async () => {
    vi.mocked(workoutSessionService.getMuscleVolume).mockResolvedValue(volume());
    render(<MuscleVolumeCard userId="u1" />);

    fireEvent.click(await screen.findByRole('radio', { name: 'workout.volumeMonth' }));
    await waitFor(() =>
      expect(workoutSessionService.getMuscleVolume).toHaveBeenLastCalledWith('u1', 28),
    );
  });

  it('opens on four weeks when this week is empty', async () => {
    vi.mocked(workoutSessionService.getMuscleVolume).mockImplementation(async (_u, days) =>
      days === 7 ? volume({ sessions: 0 }) : volume({ days: 28 }),
    );
    render(<MuscleVolumeCard userId="u1" />);

    const month = await screen.findByRole('radio', { name: 'workout.volumeMonth' });
    expect(month).toHaveAttribute('aria-checked', 'true');
  });

  it('stays away when four weeks are empty too', async () => {
    vi.mocked(workoutSessionService.getMuscleVolume).mockImplementation(async (_u, days) =>
      volume({ days, sessions: 0 }),
    );
    const { container } = render(<MuscleVolumeCard userId="u1" />);

    await waitFor(() =>
      expect(workoutSessionService.getMuscleVolume).toHaveBeenLastCalledWith('u1', 28),
    );
    expect(container).toBeEmptyDOMElement();
  });
});

const plateau: Plateau = {
  exercise: 'Bench Press',
  weeksStalled: 4,
  sessions: 6,
  bestSet: { weight: 100, reps: 5 },
  bestE1rm: 116.7,
  typicalReps: 5,
  options: {
    repRange: { from: 8, to: 12 },
    variations: [
      { slug: 'incline', nameEn: 'Incline Bench', nameHe: 'לחיצת שיפוע', equipment: 'barbell' },
    ],
    deload: {
      from: { weight: 100, sets: 5 },
      to: { weight: 90, sets: 3 },
      durationDays: 7,
    },
  },
};

describe('PlateauCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders nothing when nothing is stuck', async () => {
    vi.mocked(workoutSessionService.getPlateaus).mockResolvedValue({ plateaus: [] });
    const { container } = render(<PlateauCard userId="u1" />);
    await waitFor(() => expect(workoutSessionService.getPlateaus).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the three ways out, with the variation in the UI language', async () => {
    vi.mocked(workoutSessionService.getPlateaus).mockResolvedValue({ plateaus: [plateau] });
    render(<PlateauCard userId="u1" />);

    await screen.findByText('Bench Press');
    expect(screen.getByText(/workout.plateauRepRange.*"from":8/)).toBeInTheDocument();
    expect(screen.getByText('לחיצת שיפוע')).toBeInTheDocument();
    expect(screen.getByText(/workout.plateauDeload.*"weight":90/)).toBeInTheDocument();
  });
});

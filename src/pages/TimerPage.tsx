import { useTranslation } from 'react-i18next';
import { Container } from '@mantine/core';

import { AppLayout } from '../components/AppLayout';
import { IntervalTimer } from '../components/workout/IntervalTimer';

/** EMOM, AMRAP, intervals and Tabata, on their own screen. */
export default function TimerPage() {
  const { t } = useTranslation();

  return (
    <AppLayout>
      <Container size="xs" py="xl">
        <h1 className="mb-5 hidden font-bold text-on-surface md:block">
          {t('workout.timerTitle')}
        </h1>
        <IntervalTimer />
      </Container>
    </AppLayout>
  );
}

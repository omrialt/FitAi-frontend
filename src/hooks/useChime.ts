import { useCallback, useEffect, useRef } from 'react';

/**
 * Three rising beeps on the Web Audio API.
 *
 * The context is created on the tap that starts a timer, never on mount:
 * browsers hand out a suspended context to a page that has not been touched,
 * and one built without a gesture behind it stays silent for good. Kept alive
 * across timers rather than rebuilt per chime — contexts are a limited
 * resource and a phone will drop the oldest once a page has hoarded a few.
 */
export function useChime(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const unlock = useCallback(() => {
    if (!enabled) return;

    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;

      ctxRef.current ??= new Ctor();
      // A context can come back suspended after a tab sleeps, even once
      // unlocked, so this runs on every start rather than only the first.
      void ctxRef.current.resume();
    } catch {
      // No audio is a degraded timer, not a broken one.
    }
  }, [enabled]);

  const play = useCallback(() => {
    const ctx = ctxRef.current;
    if (!enabled || !ctx) return;

    try {
      [880, 1108, 1318].forEach((freq, i) => {
        const at = ctx.currentTime + i * 0.18;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.value = freq;

        // Ramped, not switched: a gain that jumps to zero clicks audibly.
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);

        osc.connect(gain).connect(ctx.destination);
        osc.start(at);
        osc.stop(at + 0.18);
      });
    } catch {
      // As above.
    }
  }, [enabled]);

  useEffect(() => () => void ctxRef.current?.close(), []);

  return { unlock, play };
}

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Orologio della partita: due riserve in millisecondi, incremento per mossa.
 * Il tempo del lato al tratto scorre solo quando il gioco è attivo.
 */
export function useChessClock({
  enabled,
  initialMs,
  incrementMs,
  turn,
  active,
  onTimeout,
}) {
  const [times, setTimes] = useState({ w: initialMs, b: initialMs });
  const timeoutRef = useRef(false);

  useEffect(() => {
    if (!enabled || !active) return undefined;

    let last = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;

      setTimes((previous) => {
        const next = Math.max(0, previous[turn] - delta);
        if (next === previous[turn]) return previous;
        return { ...previous, [turn]: next };
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [enabled, active, turn]);

  useEffect(() => {
    if (!enabled || !active) {
      timeoutRef.current = false;
      return;
    }
    if (times[turn] <= 0 && !timeoutRef.current) {
      timeoutRef.current = true;
      onTimeout?.(turn);
    }
  }, [times, turn, enabled, active, onTimeout]);

  const addIncrement = useCallback(
    (color) => {
      if (!enabled || !incrementMs) return;
      setTimes((previous) => ({
        ...previous,
        [color]: previous[color] + incrementMs,
      }));
    },
    [enabled, incrementMs],
  );

  const resetTimes = useCallback((nextInitialMs = initialMs) => {
    timeoutRef.current = false;
    setTimes({ w: nextInitialMs, b: nextInitialMs });
  }, [initialMs]);

  return { times, addIncrement, resetTimes };
}

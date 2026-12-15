import { useCallback, useEffect, useState } from 'react';

/** Delay between two frames for a speed between 1 (slow) and 10 (fast). */
export function frameDelay(speed: number): number {
  return Math.round(900 / (speed * speed * 0.6 + 0.4));
}

export interface Player {
  index: number;
  playing: boolean;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  step: (delta: number) => void;
  seek: (index: number) => void;
  reset: () => void;
}

/** Plays through `length` animation frames with the given speed. Restarts at 0 when the frames change. */
export function usePlayer(length: number, speed: number, framesKey: unknown): Player {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = Math.max(0, length - 1);

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [framesKey]);

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setIndex((i) => Math.min(last, i + Math.max(1, Math.floor(length / 4000)))), frameDelay(speed));
    return () => clearTimeout(timer);
  }, [playing, index, last, speed, length]);

  const play = useCallback(() => {
    setIndex((i) => (i >= last ? 0 : i));
    setPlaying(true);
  }, [last]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play]);
  const step = useCallback((delta: number) => {
    setPlaying(false);
    setIndex((i) => Math.min(last, Math.max(0, i + delta)));
  }, [last]);
  const seek = useCallback((i: number) => setIndex(Math.min(last, Math.max(0, i))), [last]);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);

  return { index: Math.min(index, last), playing, atEnd: index >= last, play, pause, toggle, step, seek, reset };
}

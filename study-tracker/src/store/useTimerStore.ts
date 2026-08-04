import { create } from "zustand";

interface TimerState {
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  intervalId: ReturnType<typeof setInterval> | null;
  onComplete: (() => void) | null;

  start: (durationMinutes: number, onComplete?: () => void) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
}

// Transient, in-memory only (no Dexie/localStorage) — the timer resets
// on a full page reload, but survives navigating between tabs since
// this store lives above the router.
export const useTimerStore = create<TimerState>((set, get) => ({
  totalSeconds: 0,
  remainingSeconds: 0,
  running: false,
  intervalId: null,
  onComplete: null,

  start: (durationMinutes, onComplete) => {
    const { intervalId } = get();
    if (intervalId) clearInterval(intervalId);

    const totalSeconds = durationMinutes * 60;
    const id = setInterval(() => {
      const { remainingSeconds, intervalId: currentId } = get();
      if (remainingSeconds <= 1) {
        if (currentId) clearInterval(currentId);
        set({ remainingSeconds: 0, running: false, intervalId: null });
        get().onComplete?.();
        return;
      }
      set({ remainingSeconds: remainingSeconds - 1 });
    }, 1000);

    set({ totalSeconds, remainingSeconds: totalSeconds, running: true, intervalId: id, onComplete: onComplete ?? null });
  },

  pause: () => {
    const { intervalId } = get();
    if (intervalId) clearInterval(intervalId);
    set({ running: false, intervalId: null });
  },

  resume: () => {
    const { remainingSeconds, intervalId } = get();
    if (intervalId || remainingSeconds <= 0) return;
    const id = setInterval(() => {
      const { remainingSeconds: r, intervalId: currentId } = get();
      if (r <= 1) {
        if (currentId) clearInterval(currentId);
        set({ remainingSeconds: 0, running: false, intervalId: null });
        get().onComplete?.();
        return;
      }
      set({ remainingSeconds: r - 1 });
    }, 1000);
    set({ running: true, intervalId: id });
  },

  reset: () => {
    const { intervalId } = get();
    if (intervalId) clearInterval(intervalId);
    set({ totalSeconds: 0, remainingSeconds: 0, running: false, intervalId: null, onComplete: null });
  },
}));

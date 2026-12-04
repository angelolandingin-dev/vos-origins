import { useCallback, useSyncExternalStore } from 'react';

export type SeasonalMode = 'auto' | 'on' | 'off';

const STORAGE_KEY = 'vos-origins.seasonal-mode';
const listeners = new Set<() => void>();

function readStoredMode(): SeasonalMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'auto' || raw === 'on' || raw === 'off') return raw;
  } catch {
    /* Storage unavailable — fall back to auto. */
  }
  return 'auto';
}

let currentMode: SeasonalMode = typeof window === 'undefined' ? 'auto' : readStoredMode();

export function isHolidaySeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return month === 11 || (month === 0 && day <= 5);
}

export function isSeasonalActive(mode: SeasonalMode): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return isHolidaySeason();
}

function applySeasonalAttribute(mode: SeasonalMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset['seasonal'] = isSeasonalActive(mode) ? 'on' : 'off';
}

applySeasonalAttribute(currentMode);

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SeasonalMode {
  return currentMode;
}

export function setSeasonalMode(mode: SeasonalMode): void {
  if (currentMode === mode) return;
  currentMode = mode;
  applySeasonalAttribute(mode);
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* Non-fatal: preference still applies for this session. */
  }
  for (const listener of listeners) {
    listener();
  }
}

export function useSeasonalEffects() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, (): SeasonalMode => 'auto');
  const setMode = useCallback((next: SeasonalMode) => setSeasonalMode(next), []);
  return {
    mode,
    setMode,
    active: isSeasonalActive(mode),
  };
}

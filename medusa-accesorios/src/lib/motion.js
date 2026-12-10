import { useSyncExternalStore } from 'react';

// Interruptor único para todo lo que se mueve solo en el sitio.
const STORAGE_KEY = 'medusa-motion';
const listeners = new Set();
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off';
  } catch {
    return false;
  }
};

let paused = readStored();

const apply = () => {
  document.documentElement.dataset.motion = paused ? 'off' : 'on';
};
apply();

export const setMotionPaused = (value) => {
  paused = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'off' : 'on');
  } catch {
    // Sin almacenamiento disponible la preferencia dura solo esta visita.
  }
  apply();
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const subscribeReduced = (listener) => {
  reducedQuery.addEventListener('change', listener);
  return () => reducedQuery.removeEventListener('change', listener);
};

export const useMotion = () => {
  const isPaused = useSyncExternalStore(subscribe, () => paused);
  const reduced = useSyncExternalStore(subscribeReduced, () => reducedQuery.matches);
  return { paused: isPaused, reduced, allowed: !isPaused && !reduced };
};

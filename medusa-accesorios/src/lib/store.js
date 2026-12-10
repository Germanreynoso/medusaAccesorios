import { useSyncExternalStore } from 'react';

// Estado compartido mínimo, sin dependencias: un valor, sus suscriptores y un hook.
export const createStore = (initial) => {
  let value = initial;
  const listeners = new Set();
  const get = () => value;
  const set = (next) => {
    value = typeof next === 'function' ? next(value) : next;
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const use = () => useSyncExternalStore(subscribe, get);
  return { get, set, use };
};

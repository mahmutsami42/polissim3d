import { useSyncExternalStore } from 'react';

export interface Store<T> {
  get: () => T;
  set: (p: Partial<T> | ((s: T) => Partial<T>)) => void;
  replace: (s: T) => void;
  sub: (f: () => void) => () => void;
}

export function createStore<T extends object>(init: T): Store<T> {
  let s = init;
  const subs = new Set<() => void>();
  return {
    get: () => s,
    set: (p) => {
      s = { ...s, ...(typeof p === 'function' ? p(s) : p) };
      subs.forEach((f) => f());
    },
    replace: (n) => {
      s = n;
      subs.forEach((f) => f());
    },
    sub: (f) => {
      subs.add(f);
      return () => { subs.delete(f); };
    },
  };
}

export function useStore<T extends object, R>(st: Store<T>, sel: (s: T) => R): R {
  return useSyncExternalStore(st.sub, () => sel(st.get()));
}

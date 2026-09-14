import { useCallback, useSyncExternalStore } from 'react';

const canMatchMedia = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/**
 * Совпадает ли медиазапрос, с подпиской на смену. Выключенный (`enabled: false`)
 * не подписывается и отвечает `false`: заданному виду меню ширина окна не нужна.
 */
export const useMediaQueryMatch = (query: string, enabled: boolean): boolean => {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!enabled || !canMatchMedia()) {
        return () => {};
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    [query, enabled],
  );
  const getSnapshot = (): boolean => enabled && canMatchMedia() && window.matchMedia(query).matches;
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
};

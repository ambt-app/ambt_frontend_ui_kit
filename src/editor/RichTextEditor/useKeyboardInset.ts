import { useEffect, useState } from 'react';

/**
 * Сколько снизу окна занимает экранная клавиатура: панель и меню на 375 встают
 * над ней (WK-12, WK-13). Без `visualViewport` (и без клавиатуры) — 0.
 */
export const useKeyboardInset = (enabled: boolean): number => {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? undefined : window.visualViewport;
    if (!enabled || !viewport) {
      setInset(0);
      return;
    }
    const measure = (): void => {
      setInset(Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)));
    };
    measure();
    viewport.addEventListener('resize', measure);
    viewport.addEventListener('scroll', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      viewport.removeEventListener('scroll', measure);
    };
  }, [enabled]);
  return inset;
};

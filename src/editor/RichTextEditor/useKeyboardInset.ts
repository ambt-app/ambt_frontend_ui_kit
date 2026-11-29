import { useEffect, useState } from 'react';

/**
 * Меньше этого остаток снизу окна — не клавиатура, а шум измерения (AMBT-319):
 * субпиксельный зазор `visualViewport`, горизонтальная полоса прокрутки, нижняя
 * панель Safari (до 83 с домашней полосой) дают 1–83px и без клавиатуры. Самая
 * низкая экранная клавиатура телефона — от 200, так что 120 их разводит. Шум,
 * принятый за клавиатуру, поставил бы сокращённую панель у низа окна поверх
 * подвала шторки или модалки.
 */
export const KEYBOARD_MIN_INSET = 120;

/**
 * Сколько снизу окна занимает экранная клавиатура: панель и меню на 375 встают
 * над ней (WK-12, WK-13). Без `visualViewport`, без клавиатуры и при остатке
 * меньше `KEYBOARD_MIN_INSET` — 0.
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
      const rest = Math.round(window.innerHeight - viewport.height - viewport.offsetTop);
      setInset(rest >= KEYBOARD_MIN_INSET ? rest : 0);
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

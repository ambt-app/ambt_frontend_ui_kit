import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { controlSheet, type SheetControl, type SheetDetent } from '../../core';

export interface UseSheetControlInput {
  /** Лист открыт и уже в документе (цель портала есть). */
  active: boolean;
  /** Слой листа `.ambt-sheet`: поверхность — его прямой ребёнок. */
  layerRef: RefObject<HTMLElement | null>;
  /** Держать достигнутую высоту свёрнутого листа — у листа выбора. */
  hold?: boolean;
  /** Смахнули свёрнутый лист вниз — закрыть, как щелчком мимо. */
  onDismiss: () => void;
}

/**
 * Положение открытого листа и ядро, которое его двигает (`controlSheet`):
 * ручка, смахивание, удержание высоты (L3-15, L3-24g).
 *
 * Положение — состояние React: по нему адаптер рисует класс поверхности и
 * `aria-expanded` ручки. Ядро просит смену положения (`onDetent`), а после
 * коммита доигрывает переход (`settle`) — в layout-эффекте, до отрисовки, иначе
 * кадр с новым классом успел бы показать лист уже на месте, без перехода.
 * Каждое открытие начинается со свёрнутого листа.
 */
export const useSheetControl = ({
  active,
  layerRef,
  hold = false,
  onDismiss,
}: UseSheetControlInput): SheetDetent => {
  const [detent, setDetent] = useState<SheetDetent>('collapsed');
  const detentRef = useRef(detent);
  detentRef.current = detent;
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  const controlRef = useRef<SheetControl | null>(null);

  useLayoutEffect(() => {
    if (!active) {
      return;
    }
    const control = controlSheet(layerRef.current, {
      detent: () => detentRef.current,
      onDetent: (next) => {
        detentRef.current = next;
        setDetent(next);
      },
      onDismiss: () => {
        dismissRef.current();
      },
      hold,
    });
    controlRef.current = control;
    return () => {
      control.release();
      controlRef.current = null;
      // Следующее открытие — снова со свёрнутого листа.
      detentRef.current = 'collapsed';
      setDetent('collapsed');
    };
  }, [active, hold, layerRef]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: переход доигрывается на каждую смену положения, само положение в теле не читается
  useLayoutEffect(() => {
    controlRef.current?.settle();
  }, [detent]);

  return detent;
};

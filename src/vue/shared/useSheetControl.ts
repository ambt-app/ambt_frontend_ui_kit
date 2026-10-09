import { type Ref, ref, watch } from 'vue';
import { controlSheet, type SheetControl, type SheetDetent } from '../../core';

export interface UseSheetControlInput {
  /** Лист открыт (вид — лист). */
  active: () => boolean;
  /** Слой листа `.ambt-sheet`: поверхность — его прямой ребёнок. */
  layer: Ref<HTMLElement | null>;
  /** Держать достигнутую высоту свёрнутого листа — у листа выбора. */
  hold?: boolean;
  /** Смахнули свёрнутый лист вниз — закрыть, как щелчком мимо. */
  onDismiss: () => void;
}

/**
 * Положение открытого листа и ядро, которое его двигает (`controlSheet`):
 * ручка, смахивание, удержание высоты (L3-15, L3-24g).
 *
 * Положение — реактивное состояние: по нему адаптер рисует класс поверхности и
 * `aria-expanded` ручки. Ядро просит смену положения (`onDetent`), а после
 * патча доигрывает переход (`settle`, `flush: 'post'`) — класс к этому моменту
 * уже в документе. Каждое открытие начинается со свёрнутого листа. Вызывать в
 * `setup`: снятие идёт вместе с компонентом.
 */
export const useSheetControl = ({
  active,
  layer,
  hold = false,
  onDismiss,
}: UseSheetControlInput): Ref<SheetDetent> => {
  const detent = ref<SheetDetent>('collapsed');
  let control: SheetControl | null = null;

  watch(
    [active, layer],
    ([isActive, node], _previous, onCleanup) => {
      if (!isActive || !node) {
        return;
      }
      const current = controlSheet(node, {
        detent: () => detent.value,
        onDetent: (next) => {
          detent.value = next;
        },
        onDismiss,
        hold,
      });
      control = current;
      onCleanup(() => {
        current.release();
        if (control === current) {
          control = null;
        }
        // Следующее открытие — снова со свёрнутого листа.
        detent.value = 'collapsed';
      });
    },
    { flush: 'post', immediate: true },
  );

  watch(
    detent,
    () => {
      control?.settle();
    },
    { flush: 'post' },
  );

  return detent;
};

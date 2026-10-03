import { type ComputedRef, computed, ref, watch } from 'vue';
import {
  resolveSheetPresentation,
  SHEET_MEDIA_QUERY,
  type SheetPresentation,
  type SheetResolvedPresentation,
} from '../../core';

/**
 * Вид выпадающей роли сейчас: панель у якоря или лист снизу (ADR-058).
 *
 * Медиазапрос слушается только у `auto`: заданному виду ширина окна не нужна.
 * Смена ширины при открытой роли её не закрывает — меняется только вид.
 * Вызывать в `setup`: подписка снимается вместе с компонентом.
 */
export const useSheetPresentation = (
  presentation: () => SheetPresentation,
): ComputedRef<SheetResolvedPresentation> => {
  const matches = ref(false);
  watch(
    presentation,
    (current, _previous, onCleanup) => {
      if (
        current !== 'auto' ||
        typeof window === 'undefined' ||
        typeof window.matchMedia !== 'function'
      ) {
        matches.value = false;
        return;
      }
      const list = window.matchMedia(SHEET_MEDIA_QUERY);
      const onChange = (): void => {
        matches.value = list.matches;
      };
      onChange();
      list.addEventListener('change', onChange);
      onCleanup(() => list.removeEventListener('change', onChange));
    },
    { immediate: true },
  );
  return computed(() => resolveSheetPresentation(presentation(), matches.value));
};

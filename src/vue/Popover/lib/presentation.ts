import type { InjectionKey, Ref } from 'vue';
import type { SheetResolvedPresentation } from '../../../core';

/**
 * Вид поповера, в котором стоит содержимое: панель у якоря или лист снизу
 * (ADR-058). Его читает встроенный `Select`: строки пикера в листе не выводят
 * невыбираемых пунктов и пояснение второй строкой (K-17). Вне поповера — панель.
 */
export const POPOVER_PRESENTATION_KEY: InjectionKey<Readonly<Ref<SheetResolvedPresentation>>> =
  Symbol('ambt-popover-presentation');

import type { InjectionKey, Ref } from 'vue';
import type { MenuResolvedPresentation } from '../../../core';

/**
 * Вид меню, в котором стоит пункт. Пункт рисуется `PopupItem` в панели и
 * `ActionSheetItem` в листе — оформление остаётся за ними, роль только выбирает.
 * Вне меню пункт — панельный.
 */
export const MENU_PRESENTATION_KEY: InjectionKey<Readonly<Ref<MenuResolvedPresentation>>> =
  Symbol('ambt-menu-presentation');

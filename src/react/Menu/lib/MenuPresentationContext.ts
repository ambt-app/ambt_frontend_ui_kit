import { createContext } from 'react';
import type { MenuResolvedPresentation } from '../../../core';

/**
 * Вид меню, в котором стоит пункт. Пункт рисуется `PopupItem` в панели и
 * `ActionSheetItem` в листе — оформление остаётся за ними, роль только выбирает.
 * Вне меню пункт — панельный.
 */
export const MenuPresentationContext = createContext<MenuResolvedPresentation>('panel');

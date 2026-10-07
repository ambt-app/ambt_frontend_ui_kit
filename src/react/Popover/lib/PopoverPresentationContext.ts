import { createContext } from 'react';
import type { SheetResolvedPresentation } from '../../../core';

/**
 * Вид поповера, в котором стоит содержимое: панель у якоря или лист снизу
 * (ADR-058). Его читает встроенный `Select`: строки пикера в листе не выводят
 * невыбираемых пунктов и пояснение второй строкой (K-17). Вне поповера — панель.
 */
export const PopoverPresentationContext = createContext<SheetResolvedPresentation>('panel');

import {
  resolveSheetPresentation,
  SHEET_MEDIA_QUERY,
  type SheetPresentation,
  type SheetResolvedPresentation,
} from '../../core';
import { useMediaQueryMatch } from './useMediaQueryMatch';

/**
 * Вид выпадающей роли сейчас: панель у якоря или лист снизу (ADR-058).
 *
 * Медиазапрос слушается только у `auto`: заданному виду ширина окна не нужна.
 * Смена ширины при открытой роли её не закрывает — меняется только вид.
 */
export const useSheetPresentation = (
  presentation: SheetPresentation,
): SheetResolvedPresentation => {
  const matches = useMediaQueryMatch(SHEET_MEDIA_QUERY, presentation === 'auto');
  return resolveSheetPresentation(presentation, matches);
};

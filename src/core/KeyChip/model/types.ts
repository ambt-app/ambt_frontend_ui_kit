/** `bordered` — с рамкой (шапки и карточки), `plain` — без (плотные строки). */
export type KeyChipVariant = 'bordered' | 'plain';

/**
 * Кегль ключа. 11.5 — канон прототипа: пять ключей из семи набраны им, и
 * рамочные, и без рамки. 11 остаётся вторым кеглём для плотных строк.
 *
 * Прежняя пара 12/11 повторяла кадр Figma, а кадр снят с прототипа до его
 * выравнивания 04.09 — то есть повторяла устаревший слепок.
 */
export type KeyChipSize = 11.5 | 11;

/** Всё, что нужно ядру для расчёта вида чипа ключа, без типов конкретного фреймворка. */
export interface KeyChipViewInput {
  variant?: KeyChipVariant;
  size?: KeyChipSize;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface KeyChipView {
  className: string;
}

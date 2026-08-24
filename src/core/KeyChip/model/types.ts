/** `bordered` — с рамкой (шапки и карточки), `plain` — без (плотные строки). */
export type KeyChipVariant = 'bordered' | 'plain';

/** Кегль повторяет Figma Key Chip → Size (12 / 11 px). */
export type KeyChipSize = 12 | 11;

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

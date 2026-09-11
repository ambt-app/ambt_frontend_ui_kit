/**
 * Одиннадцать стилей типографики: семь из Ambt–v1, вторичный слой 12.5px и три
 * ступени из прототипа — имя сущности 16/500 и 16/600 и имя в строке 13.5/500.
 */
export type TextVariant =
  | 'display-h1'
  | 'display-h2'
  | 'body-regular'
  | 'body-small'
  | 'body-medium'
  | 'body-accent'
  | 'body-title-medium'
  | 'body-title-accent'
  | 'body-item-medium'
  | 'mono-label'
  | 'mono-small';

/** HTML-тег корня Text (простой union, без ElementType). */
export type TextTag = 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'label' | 'div' | 'a';

/** Всё, что нужно ядру для расчёта вида текста, без типов конкретного фреймворка. */
export interface TextViewInput {
  variant?: TextVariant;
  as?: TextTag;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface TextView {
  className: string;
  tag: TextTag;
}

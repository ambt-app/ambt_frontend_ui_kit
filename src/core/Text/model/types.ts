/** Семь стилей типографики Ambt–v1 (страница Design System, «00 · Типографика»). */
export type TextVariant =
  | 'display-h1'
  | 'display-h2'
  | 'body-regular'
  | 'body-medium'
  | 'body-accent'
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

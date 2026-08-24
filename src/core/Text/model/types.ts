/** Варианты типографики (зеркало Figma Typography — Inter). */
export type TextVariant =
  | 'heading-h1'
  | 'heading-h2'
  | 'heading-h3'
  | 'heading-display'
  | 'subtitle-bold'
  | 'subtitle'
  | 'subtitle-medium'
  | 'body-large'
  | 'body-large-medium'
  | 'body-regular'
  | 'body-medium'
  | 'body-small'
  | 'caption'
  | 'label-medium'
  | 'label-regular'
  | 'label-small'
  | 'link'
  | 'link-small'
  | 'nav'
  | 'button'
  | 'badge'
  | 'mono-key'
  | 'mono-key-small';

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

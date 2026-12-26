/**
 * `md` — поле шапки панели поиска (CH-12): высота 36, лупа 16, текст 14. `sm` — поле строки
 * быстрого поиска (CH-13): высота 32, лупа 15, текст 13.5. На 375 оба выше: 44 и 40.
 */
export type SearchFieldSize = 'md' | 'sm';

/** Всё, что нужно ядру для расчёта вида SearchField, без типов конкретного фреймворка. */
export interface SearchFieldViewInput {
  size?: SearchFieldSize;
  /** В поле есть текст: только тогда рисуется кнопка очистки. */
  hasValue?: boolean;
  /** Есть обработчик очистки: без него кнопки нет вовсе. */
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SearchFieldView {
  rootClassName: string;
  iconClassName: string;
  controlClassName: string;
  clearClassName: string;
  showClear: boolean;
  isDisabled: boolean;
}

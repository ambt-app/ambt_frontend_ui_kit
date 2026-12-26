/** Что открывает чип: значение `aria-haspopup`, по нему же рисуется ▾. */
export type FilterChipPopup = 'dialog' | 'menu' | 'listbox';

/** Всё, что нужно ядру для расчёта вида FilterChip, без типов конкретного фреймворка. */
export interface FilterChipViewInput {
  /** Фильтр включён (заливка `--ink`). Значение `aria-pressed`. */
  pressed?: boolean;
  /** Чип открывает меню, диалог или список: справа ▾, на теле — `aria-haspopup`. */
  popup?: FilterChipPopup;
  /** Справа есть кнопка ✕ «снять фильтр». */
  dismissible?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface FilterChipView {
  rootClassName: string;
  mainClassName: string;
  labelClassName: string;
  caretClassName: string;
  dismissClassName: string;
  isPressed: boolean;
  popup: FilterChipPopup | undefined;
  showCaret: boolean;
  showDismiss: boolean;
  isDisabled: boolean;
}

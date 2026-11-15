/**
 * Размер кнопки-поля (K-52).
 *
 * - `small` — строка счёта «Задач» от 768: `--fb` 12.5, поля 5 30 5 10, подпись
 *   `--sub`, значение `--ink` 500, каретка справа 8. Ширина — по содержимому.
 * - `default` — ряд фильтров на 375: 13.5/500, поля 9 32 9 12, высота 40, подпись
 *   и значение `--ink`, каретка справа 10. Во всю ширину ряда.
 */
export type SelectButtonSize = 'default' | 'small';

/** Всё, что нужно ядру для расчёта вида, без типов конкретного фреймворка. */
export interface SelectButtonViewInput {
  size?: SelectButtonSize;
  /** Выбрано значение не по умолчанию: рамка `--accT`, как у применённого фильтра. */
  active?: boolean;
  /** Меню этой кнопки открыто: рамка `--accT` и `aria-expanded="true"`. */
  expanded?: boolean;
  /** Подпись в поле перед значением («Сортировка:»). */
  hasPrefix?: boolean;
  className?: string;
}

/** Готовая модель для рендера. */
export interface SelectButtonView {
  className: string;
  prefixClassName: string;
  valueClassName: string;
  caretClassName: string;
  showPrefix: boolean;
  ariaExpanded: boolean;
}

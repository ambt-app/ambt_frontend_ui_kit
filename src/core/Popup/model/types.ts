/**
 * Тон подписи пункта. В макете «Disabled» — четвёртое значение оси Tone, но в коде
 * это отдельный булев `disabled`: так же, как у Button, где состояния макета
 * разложены на `variant` + `disabled`. Иначе выключенный опасный пункт пришлось бы
 * называть отдельным тоном.
 */
export type PopupItemTone = 'normal' | 'danger' | 'muted';

/** Всё, что нужно ядру для расчёта вида поповера, без типов конкретного фреймворка. */
export interface PopupViewInput {
  className?: string;
}

/**
 * Готовая модель для рендера поповера. Восемь слотов-пунктов и два разделителя
 * в макете — обход ограничения редактора макетов (настоящий слот там не
 * выживает), а не требование к коду: здесь это обычные дети.
 */
export interface PopupView {
  className: string;
  role: 'menu';
}

/** Всё, что нужно ядру для расчёта вида пункта меню. */
export interface PopupItemViewInput {
  tone?: PopupItemTone;
  disabled?: boolean;
  /**
   * Выключенный пункт остаётся в фокусе: `aria-disabled` вместо нативного
   * `disabled`. Так пункт живёт в меню с клавиатурой (WAI-ARIA APG: погашенный
   * пункт встаёт в обход стрелками, скринридер читает «недоступно»). Выбрать его
   * нельзя — щелчок и Enter/пробел гасит адаптер.
   */
  focusableWhenDisabled?: boolean;
  hasIcon?: boolean;
  /** Точка категории колонки слева от подписи. */
  hasDot?: boolean;
  /**
   * Пункт списка выбора (K-07, K-17): `undefined` — оси нет, раскладка прежняя;
   * `false` — пустая колонка 8 слева; `true` — в ней точка 7 `--accent`, подпись
   * 600. Роль пункта остаётся `menuitem`: `menuitemradio` с `aria-checked` — этап
   * А вместе с `MenuItem.checked`, обход стрелками у меню ищет `menuitem`.
   */
  selected?: boolean;
  hasCounter?: boolean;
  hasKey?: boolean;
  /** Стрелка подменю справа. */
  hasTrailing?: boolean;
  /**
   * Подсказка второй строкой под подписью: почему пункт погашен, что он сделает.
   * У прототипа её у пункта меню нет — ось кита (решение владельца 15.09).
   */
  hasHint?: boolean;
  className?: string;
}

/** Готовая модель для рендера пункта: адаптеру остаётся разложить её по атрибутам. */
export interface PopupItemView {
  className: string;
  iconClassName: string;
  dotClassName: string;
  /** Колонка точки выбранного — общий слот `core/shared/selection`. */
  selectionClassName: string;
  selectionDotClassName: string;
  /** Колонка, в которую встают подпись и подсказка. Без подсказки её нет. */
  textClassName: string;
  labelClassName: string;
  hintClassName: string;
  counterClassName: string;
  keyClassName: string;
  trailingClassName: string;
  showIcon: boolean;
  showDot: boolean;
  /** Колонка точки выбранного: у пункта с переданным `selected`. */
  showSelection: boolean;
  /** Точка в колонке — только у выбранного. */
  showSelectionDot: boolean;
  showHint: boolean;
  showCounter: boolean;
  showKey: boolean;
  showTrailing: boolean;
  role: 'menuitem';
  /** Нативный `disabled`: пункт выключен и фокус не принимает. */
  disabled: boolean;
  /** `aria-disabled` пункта, выключенного без потери фокуса; `undefined` — атрибута нет. */
  ariaDisabled: 'true' | undefined;
}

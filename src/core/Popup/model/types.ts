import type { CheckRole, MenuItemAriaRole } from '../../shared/selection';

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
   * 600. Роль пункта остаётся `menuitem`: выбор с ролью — `checked` ниже
   * (`menuitemradio` с `aria-checked`, K-53).
   */
  selected?: boolean;
  /**
   * Пункт выбора меню (K-53, `MenuItem.checked`): `undefined` — оси нет,
   * `menuitem`; `false` / `true` — `menuitemradio` с `aria-checked`, колонка 16
   * слева, ✓ 14 `--accT` у отмеченного.
   */
  checked?: boolean;
  /**
   * Роль пункта выбора: `radio` — `menuitemradio`, один из группы; `checkbox` —
   * `menuitemcheckbox`, отмечено может быть несколько (фильтр-мультивыбор, K-53).
   * Без `checked` не действует. По умолчанию: `radio`.
   */
  checkRole?: CheckRole;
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
  /** Колонка отметки ✓ — общий слот `core/shared/selection`. */
  checkClassName: string;
  checkIconClassName: string;
  /** Колонка отметки: у пункта с переданным `checked`. */
  showCheck: boolean;
  /** ✓ в колонке — только у отмеченного. */
  showCheckIcon: boolean;
  role: MenuItemAriaRole;
  /** `aria-checked` пункта выбора; `undefined` — атрибута нет. */
  ariaChecked: 'true' | 'false' | undefined;
  /** Нативный `disabled`: пункт выключен и фокус не принимает. */
  disabled: boolean;
  /** `aria-disabled` пункта, выключенного без потери фокуса; `undefined` — атрибута нет. */
  ariaDisabled: 'true' | undefined;
}

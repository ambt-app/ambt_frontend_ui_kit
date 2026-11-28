import type { CheckRole, MenuItemAriaRole } from '../../shared/selection';

/**
 * Тон подписи пункта. В макете «Disabled» — третье значение той же оси Tone,
 * но выключенность ортогональна тону: красный пункт тоже бывает выключен.
 * Поэтому в коде она вынесена в отдельный флаг `disabled` (как в Button).
 */
export type ActionSheetItemTone = 'normal' | 'danger';

/** Всё, что нужно ядру для расчёта вида листа снизу, без типов конкретного фреймворка. */
export interface ActionSheetViewInput {
  /** Заголовок необязателен: лист над списком колонок идёт сразу с пунктов. */
  hasTitle?: boolean;
  className?: string;
}

/** Готовая модель для рендера листа: адаптеру остаётся разложить её по атрибутам. */
export interface ActionSheetView {
  className: string;
  grabberClassName: string;
  handleClassName: string;
  contentClassName: string;
  titleClassName: string;
  showTitle: boolean;
  role: 'menu';
}

/** Всё, что нужно ядру для расчёта вида пункта листа. */
export interface ActionSheetItemViewInput {
  tone?: ActionSheetItemTone;
  disabled?: boolean;
  /** Выключенный пункт остаётся в фокусе: `aria-disabled` вместо `disabled` — как у `PopupItem`. */
  focusableWhenDisabled?: boolean;
  /** Пункт списка выбора — как у `PopupItem`: колонка 8 и точка 7 у выбранного. */
  selected?: boolean;
  /** Пункт выбора меню — как у `PopupItem`: `menuitemradio` и колонка ✓. */
  checked?: boolean;
  /** Роль пункта выбора — как у `PopupItem`: `radio` или `checkbox`. */
  checkRole?: CheckRole;
  hasIcon?: boolean;
  hasTrailing?: boolean;
  /** Подсказка второй строкой под подписью — как у `PopupItem`. */
  hasHint?: boolean;
  className?: string;
}

/** Готовая модель для рендера пункта. */
export interface ActionSheetItemView {
  className: string;
  iconClassName: string;
  /** Колонка точки выбранного — общий слот `core/shared/selection`. */
  selectionClassName: string;
  selectionDotClassName: string;
  /** Колонка, в которую встают подпись и подсказка. Без подсказки её нет. */
  textClassName: string;
  labelClassName: string;
  hintClassName: string;
  trailingClassName: string;
  /** Колонка точки выбранного: у пункта с переданным `selected`. */
  showSelection: boolean;
  /** Точка в колонке — только у выбранного. */
  showSelectionDot: boolean;
  showIcon: boolean;
  showHint: boolean;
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

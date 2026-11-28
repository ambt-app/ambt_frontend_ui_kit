/**
 * Слот точки выбранного — одна разметка у пунктов списков выбора: `PopupItem` в
 * панели, `ActionSheetItem` в листе и строк пикера `Select` (K-07 и K-17,
 * страница 08 проекта Claude Design). Колонка 8 стоит у каждого пункта списка,
 * точка 7 `--accent` — только у выбранного, поэтому подписи соседей стоят ровно.
 *
 * Имена продублированы литералами по той же причине, что `classNames.ts`
 * компонентов. Правила — в `core/Popup/styles.scss`: общие классы живут у одной
 * роли, как `.ambt-sheet*` у `ActionSheet`, а `dist/styles.css` всё равно один.
 */
export const selectionClassNames = {
  slot: 'ambt-selection',
  dot: 'ambt-selection__dot',
} as const;

/** Вид слота: рисовать ли колонку и точку в ней. */
export interface SelectionSlotView {
  slotClassName: string;
  dotClassName: string;
  /** Колонка есть у пункта списка выбора — у выбранного и у невыбранного. */
  showSlot: boolean;
  /** Точка — только у выбранного. */
  showDot: boolean;
}

/**
 * `selected` не передан — пункт не в списке выбора: колонки нет, раскладка как
 * до оси. `false` — колонка пустая, `true` — с точкой.
 */
export const resolveSelectionSlotView = (selected: boolean | undefined): SelectionSlotView => ({
  slotClassName: selectionClassNames.slot,
  dotClassName: selectionClassNames.dot,
  showSlot: selected !== undefined,
  showDot: selected === true,
});

/**
 * Колонка отметки ✓ — пункт выбора меню (`MenuItem.checked`, K-53): группа
 * «Поле» / «Порядок» меню сортировки, в каждой отмечен один пункт. Колонка 16
 * стоит у каждого пункта группы, ✓ 14 `--accT` — только у отмеченного (MenuPanel
 * `check`). Роль пункта — `menuitemradio` с `aria-checked`: отметка без роли
 * скринридеру выбранное не скажет. Правила — в `core/Popup/styles.scss`, рядом
 * со слотом точки.
 *
 * Мультивыбор (`checkRole: 'checkbox'`, K-53, фильтры «Приоритет» и
 * «Серьёзность» доски и «Задач», MenuPanel `multi`) — та же колонка и та же ✓, но
 * роль `menuitemcheckbox`: отмечено может быть несколько пунктов, и скринридер
 * читает их флажками, а не переключателями.
 */
export const checkClassNames = {
  slot: 'ambt-check-slot',
  icon: 'ambt-check-slot__icon',
} as const;

/**
 * Роль пункта выбора: `radio` — один из группы (`menuitemradio`), `checkbox` —
 * несколько сразу (`menuitemcheckbox`).
 */
export type CheckRole = 'radio' | 'checkbox';

/** Роль пункта меню по ARIA. */
export type MenuItemAriaRole = 'menuitem' | 'menuitemradio' | 'menuitemcheckbox';

/** Вид колонки отметки и роль пункта. */
export interface CheckSlotView {
  slotClassName: string;
  iconClassName: string;
  /** Колонка есть у пункта выбора — у отмеченного и у неотмеченного. */
  showSlot: boolean;
  /** ✓ — только у отмеченного. */
  showIcon: boolean;
  role: MenuItemAriaRole;
  /** `aria-checked`; `undefined` — атрибута нет (пункт не выбора). */
  ariaChecked: 'true' | 'false' | undefined;
}

/**
 * `checked` не передан — обычный пункт меню: колонки нет, роль `menuitem`, и
 * `checkRole` ни на что не влияет. `false` / `true` — пункт выбора: колонка
 * пустая или с ✓, роль — `menuitemradio` (по умолчанию) или `menuitemcheckbox`
 * (`checkRole: 'checkbox'`).
 */
export const resolveCheckSlotView = (
  checked: boolean | undefined,
  checkRole: CheckRole = 'radio',
): CheckSlotView => ({
  slotClassName: checkClassNames.slot,
  iconClassName: checkClassNames.icon,
  showSlot: checked !== undefined,
  showIcon: checked === true,
  role:
    checked === undefined
      ? 'menuitem'
      : checkRole === 'checkbox'
        ? 'menuitemcheckbox'
        : 'menuitemradio',
  ariaChecked: checked === undefined ? undefined : checked ? 'true' : 'false',
});

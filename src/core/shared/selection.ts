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

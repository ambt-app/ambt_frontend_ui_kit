/**
 * Уровень приоритета задачи (ADR-077, решение 1): пять уровней от высшего к
 * низшему. «Без приоритета» — отсутствие уровня (`null` / `undefined`), а не
 * шестое значение: значка у него нет.
 */
export type PriorityLevel = 'highest' | 'high' | 'medium' | 'low' | 'lowest';

/**
 * Размер значка в px (K-54): 16 — карточка доски, 15 — рядом с подписью (шторка,
 * списки выбора), 12 — плотные строки.
 */
export type PriorityIconSize = 12 | 15 | 16;

export interface PriorityIconViewInput {
  level?: PriorityLevel | null;
  size?: PriorityIconSize;
  className?: string;
}

export interface PriorityIconView {
  /** Уровня нет — компонент ничего не рисует и места не держит. */
  visible: boolean;
  /** Уровень, если он из пяти известных; иначе `null`. */
  level: PriorityLevel | null;
  className: string;
}

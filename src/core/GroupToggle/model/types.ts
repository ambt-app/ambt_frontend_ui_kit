/** Где стоит шапка группы: строка таблицы (≥ 768) или над карточками (< 768). */
export type GroupToggleVariant = 'table' | 'card';

/** Категория колонки для точки шапки группы «Статус» по категориям (NF-25). */
export type GroupToggleDot = 'todo' | 'progress' | 'done';

export interface GroupToggleViewInput {
  expanded: boolean;
  variant?: GroupToggleVariant;
  className?: string;
}

export interface GroupToggleView {
  className: string;
}

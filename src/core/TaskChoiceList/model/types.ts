import type { SheetResolvedPresentation } from '../../shared';

export interface TaskChoiceListViewInput {
  /** Панель (окно от 768) или лист снизу (≤ 767). */
  presentation: SheetResolvedPresentation;
  className?: string;
}

export interface TaskChoiceListView {
  className: string;
  /** Сколько строк рисуется и под сколько держится высота: 5 в окне, 3 на листе. */
  maxRows: number;
  /** Колонка задачи («К выполнению») — только в окне; на листе ей нет места. */
  showColumn: boolean;
}

export interface TaskChoiceRowViewInput {
  checked: boolean;
}

export interface TaskChoiceRowView {
  className: string;
}

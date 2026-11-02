/** Тип задачи трекера — красит иконку типа (как K-18). */
export type TaskChipType = 'epic' | 'story' | 'task' | 'bug' | 'subtask';

/** Категория колонки статуса — цвет точки: к выполнению, в работе, готово. */
export type TaskChipStatusTone = 'todo' | 'progress' | 'done';

/**
 * Задача недоступна читателю (ADR-074, решение 5): `noAccess` — нет гранта или
 * лицензии трекера, `deleted` — задачи нет (`not_found`: очищена, опечатка,
 * чужая организация). Ключ остаётся — он и есть упоминание;
 * названия, типа и статуса нет, вместо них замок или корзина и подпись.
 */
export type TaskChipUnavailable = 'noAccess' | 'deleted';

export interface TaskChipViewInput {
  unavailable?: TaskChipUnavailable;
  type?: TaskChipType;
  statusTone?: TaskChipStatusTone;
  archived?: boolean;
  hasTitle: boolean;
  hasStatus: boolean;
  className?: string;
}

export interface TaskChipView {
  rootClassName: string;
  typeClassName: string;
  keyClassName: string;
  titleClassName: string;
  statusClassName: string;
  dotClassName: string;
  stateClassName: string;
  /** Иконка состояния вместо типа: замок у «Нет доступа», корзина у «Удалено». */
  stateIcon: 'lock' | 'trash' | null;
  /** Подпись состояния вместо названия и статуса. */
  showState: boolean;
  /** Иконка типа — у живой задачи с известным типом; в архиве её нет. */
  showType: boolean;
  showTitle: boolean;
  showStatus: boolean;
  /** Точка статуса — у живой задачи; в архиве вместо неё слово «в архиве». */
  showDot: boolean;
}

export interface TaskChipLabelInput {
  taskKey: string;
  unavailable?: TaskChipUnavailable;
  /** Подпись состояния, уже выбранная по `unavailable`. */
  stateLabel?: string;
  title?: string;
  status?: string;
}

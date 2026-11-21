/** Тип задачи трекера — красит иконку типа (как K-18). */
export type TaskChipType = 'epic' | 'story' | 'task' | 'bug' | 'subtask';

/** Категория колонки статуса — цвет точки: к выполнению, в работе, готово. */
export type TaskChipStatusTone = 'todo' | 'progress' | 'done';

/**
 * Задача недоступна читателю (ADR-074, решение 5): `noAccess` — нет гранта или
 * лицензии трекера, `deleted` — задачи нет (`not_found`: очищена, опечатка,
 * чужая организация). Ключ остаётся — он и есть упоминание;
 * названия, типа и статуса нет; у «нет доступа» — замок, у обоих — пунктир,
 * «· подпись» и не ссылка (K-39).
 */
export type TaskChipUnavailable = 'noAccess' | 'deleted';

/**
 * Размер чипа. `compact` — в отрывке строки уведомления (K-15, NF-11.18, NF-11.19):
 * высота 20, текст 12, значок 12, ключ моно 11, название до 132 (на ≤ 767 — до 96).
 */
export type TaskChipSize = 'default' | 'compact';

export interface TaskChipViewInput {
  size?: TaskChipSize;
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
  /** Иконка состояния вместо типа: замок у «нет доступа»; у «удалена» — без иконки (K-39). */
  stateIcon: 'lock' | null;
  /** Чип — ссылка: у «нет доступа» и «удалена» нет, даже если адрес передан (K-39). */
  interactive: boolean;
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

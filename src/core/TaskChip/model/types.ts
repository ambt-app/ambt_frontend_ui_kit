/** Тип задачи трекера — красит иконку типа (как K-18). */
export type TaskChipType = 'epic' | 'story' | 'task' | 'bug' | 'subtask';

/** Категория колонки статуса — цвет точки: к выполнению, в работе, готово. */
export type TaskChipStatusTone = 'todo' | 'progress' | 'done';

export interface TaskChipViewInput {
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
  /** Иконка типа — у живой задачи с известным типом; в архиве её нет. */
  showType: boolean;
  showTitle: boolean;
  showStatus: boolean;
  /** Точка статуса — у живой задачи; в архиве вместо неё слово «в архиве». */
  showDot: boolean;
}

export interface TaskChipLabelInput {
  taskKey: string;
  title?: string;
  status?: string;
}

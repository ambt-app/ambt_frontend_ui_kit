import { taskChipClassNames } from './classNames';
import type {
  TaskChipLabelInput,
  TaskChipStatusTone,
  TaskChipType,
  TaskChipView,
  TaskChipViewInput,
} from './model/types';

/**
 * Чип задачи трекера в тексте страницы вики (K-25; `WikiDoc.dc.html` :26, :45,
 * :128–146; WK-09.1…09.5): иконка типа, ключ, название и статус точкой и
 * словом. Нет доступа к трекеру — только ключ; задача в архиве — пунктир,
 * --sub и «в архиве». Сведения о задаче приносит потребитель: кит в API не
 * ходит (ADR-067, решение 7).
 */

const typeClass: Record<TaskChipType, string> = {
  epic: taskChipClassNames.typeEpic,
  story: taskChipClassNames.typeStory,
  task: taskChipClassNames.typeTask,
  bug: taskChipClassNames.typeBug,
  subtask: taskChipClassNames.typeSubtask,
};

const dotClass: Record<TaskChipStatusTone, string> = {
  todo: taskChipClassNames.dotTodo,
  progress: taskChipClassNames.dotProgress,
  done: taskChipClassNames.dotDone,
};

export const resolveTaskChipView = ({
  type,
  statusTone = 'todo',
  archived = false,
  hasTitle,
  hasStatus,
  className,
}: TaskChipViewInput): TaskChipView => ({
  rootClassName: [taskChipClassNames.root, archived && taskChipClassNames.archived, className]
    .filter(Boolean)
    .join(' '),
  typeClassName: type ? `${taskChipClassNames.type} ${typeClass[type]}` : taskChipClassNames.type,
  keyClassName: taskChipClassNames.key,
  titleClassName: taskChipClassNames.title,
  statusClassName: taskChipClassNames.status,
  dotClassName: `${taskChipClassNames.dot} ${dotClass[statusTone]}`,
  showType: Boolean(type) && !archived,
  showTitle: hasTitle,
  showStatus: hasStatus,
  showDot: hasStatus && !archived,
});

/**
 * Доступное имя: «DEV-14 · Перенести авторизацию на новый шлюз · В работе».
 * Название на экране режется многоточием — в имени оно целиком.
 */
export const resolveTaskChipLabel = ({ taskKey, title, status }: TaskChipLabelInput): string =>
  [taskKey, title, status].filter(Boolean).join(' · ');

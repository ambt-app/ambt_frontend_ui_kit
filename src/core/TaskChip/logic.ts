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
 * словом. Нет доступа к задаче — `unavailable="noAccess"` (K-39); задача в архиве — пунктир,
 * --sub и «в архиве». Нет доступа к задаче или она удалена (AMBT-171) — ключ,
 * «· нет доступа» с замком или «· удалена», пунктир, не ссылка (K-39). Сведения о задаче приносит потребитель: кит в API не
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
  size = 'default',
  type,
  statusTone = 'todo',
  archived = false,
  unavailable,
  hasTitle,
  hasStatus,
  className,
}: TaskChipViewInput): TaskChipView => {
  // Недоступная задача — только ключ и состояние: ни названия, ни типа, ни
  // статуса, даже если потребитель их передал (AMBT-171). Архив при этом не
  // рисуется: о задаче без доступа не известно и то, что она в архиве.
  const live = !unavailable;
  const stateClass =
    unavailable === 'noAccess'
      ? taskChipClassNames.noAccess
      : unavailable === 'deleted'
        ? taskChipClassNames.deleted
        : archived && taskChipClassNames.archived;

  return {
    rootClassName: [
      taskChipClassNames.root,
      size === 'compact' && taskChipClassNames.compact,
      stateClass,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    // У недоступной задачи нет иконки типа (у «нет доступа» — замок --sub):
    // модификатор типа выдал бы по цвету, баг это, история или эпик.
    typeClassName:
      live && type ? `${taskChipClassNames.type} ${typeClass[type]}` : taskChipClassNames.type,
    keyClassName: taskChipClassNames.key,
    titleClassName: taskChipClassNames.title,
    statusClassName: taskChipClassNames.status,
    dotClassName: `${taskChipClassNames.dot} ${dotClass[statusTone]}`,
    stateClassName: taskChipClassNames.state,
    // K-39: у «нет доступа» — замок 13, у «удалена» иконки нет.
    stateIcon: unavailable === 'noAccess' ? 'lock' : null,
    interactive: live,
    showType: live && Boolean(type) && !archived,
    showTitle: live && hasTitle,
    showStatus: live && hasStatus,
    showDot: live && hasStatus && !archived,
    showState: !live,
  };
};

/**
 * Доступное имя: «DEV-14 · Перенести авторизацию на новый шлюз · В работе».
 * Название на экране режется многоточием — в имени оно целиком.
 */
export const resolveTaskChipLabel = ({
  taskKey,
  title,
  status,
  unavailable,
  stateLabel,
}: TaskChipLabelInput): string =>
  (unavailable ? [taskKey, stateLabel] : [taskKey, title, status]).filter(Boolean).join(' · ');

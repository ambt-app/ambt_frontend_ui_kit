import { taskChoiceListClassNames as c } from './classNames';
import type {
  TaskChoiceListView,
  TaskChoiceListViewInput,
  TaskChoiceRowView,
  TaskChoiceRowViewInput,
} from './model/types';

/**
 * Список задач с выбором одной (ADR-081, решения 4 и 6; кадры NF-20): блок
 * «Похожие задачи» в окне создания. Строка — кольцо выбора, ключ-ссылка в новую
 * вкладку, название с многоточием, колонка и пометка «Готово». Тексты, адреса и
 * выдача — у потребителя: кит в API не ходит.
 *
 * Строк в окне — до 5, на листе снизу — до 3 и без колонки (ADR-081, р. 6).
 * Высота блока держится под это число строк и при пустой выдаче: поля под
 * курсором не двигаются (NF-20.3).
 */
export const TASK_CHOICE_LIST_MAX_ROWS = { panel: 5, sheet: 3 } as const;

export const resolveTaskChoiceListView = ({
  presentation,
  className,
}: TaskChoiceListViewInput): TaskChoiceListView => ({
  className: [c.root, presentation === 'sheet' ? c.sheet : null, className]
    .filter(Boolean)
    .join(' '),
  maxRows: TASK_CHOICE_LIST_MAX_ROWS[presentation],
  showColumn: presentation === 'panel',
});

export const resolveTaskChoiceRowView = ({
  checked,
}: TaskChoiceRowViewInput): TaskChoiceRowView => ({
  className: checked ? `${c.row} ${c.rowChecked}` : c.row,
});

/**
 * Строки, которые рисуются: первые `maxRows`. Выбранная строка за пределом
 * (выбрали пятую в окне, окно сузилось до листа) встаёт последней вместо
 * обычной: выбор, который уйдёт в «Создать и связать как дубль», всегда виден.
 */
export const resolveTaskChoiceListRows = <T extends { taskKey: string }>(
  items: readonly T[],
  maxRows: number,
  value: string | null | undefined,
): T[] => {
  const head = items.slice(0, maxRows);
  if (value == null || head.some((item) => item.taskKey === value)) {
    return head;
  }
  const selected = items.find((item) => item.taskKey === value);
  if (!selected || maxRows < 1) {
    return head;
  }
  return [...head.slice(0, maxRows - 1), selected];
};

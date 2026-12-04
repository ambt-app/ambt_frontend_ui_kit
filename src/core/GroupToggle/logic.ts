import { groupToggleClassNames as c } from './classNames';
import type { GroupToggleDot, GroupToggleView, GroupToggleViewInput } from './model/types';

/**
 * Кнопка свёртки группы (ADR-086, решения 9 и 10, ADR-031 р. 2; кадры NF-25):
 * шеврон, ведущий знак (аватар 22, значок приоритета 16, точка категории),
 * подпись, пометка «вы» и число задач. `aria-expanded` — состояние группы.
 * В таблице её несёт `TableGroupRow`, над карточками узкого экрана — сама.
 */
export const resolveGroupToggleView = ({
  expanded,
  variant = 'table',
  className,
}: GroupToggleViewInput): GroupToggleView => ({
  className: [
    c.root,
    variant === 'card' ? c.card : c.table,
    expanded ? null : c.collapsed,
    className,
  ]
    .filter(Boolean)
    .join(' '),
});

/** Кнопка «Показать ещё в группе (N)» — под строками группы (NF-25, строки 78 и 109). */
export const resolveGroupMoreClassName = (
  variant: GroupToggleViewInput['variant'] = 'table',
  className?: string,
): string => [c.more, variant === 'card' ? c.moreCard : null, className].filter(Boolean).join(' ');

const dotClass: Record<GroupToggleDot, string> = {
  todo: c.dotTodo,
  progress: c.dotProgress,
  done: c.dotDone,
};

export const resolveGroupToggleDotClassName = (dot: GroupToggleDot): string =>
  `${c.dot} ${dotClass[dot]}`;

import { skeletonClassNames } from '../Skeleton/classNames';
import { versionListClassNames } from './classNames';
import type {
  VersionListItem,
  VersionListView,
  VersionListViewInput,
  VersionRowLabelInput,
  VersionRowView,
  VersionRowViewInput,
} from './model/types';

/**
 * История версий страницы вики (K-27; `WikiHistory.dc.html`, WK-19, WK-20.4).
 *
 * Строка — номер версии с плашкой «текущая» у верхней и строка меты «автор ·
 * время»; открытая версия — подложка --s2 и маркер --mw слева. История —
 * навигация, а не выбор значения: строка — кнопка с `aria-current`, а не
 * `option`, и стрелка двигает только фокус — открытие версии дорогое, его
 * делают Enter и пробел.
 */

/**
 * Заглушки загрузки — шесть строк, как в WK-19.6; ширины заголовка в % — по
 * очереди из макета, чтобы ряд не выглядел частоколом одинаковых полос.
 */
export const VERSION_LIST_SKELETON_WIDTHS = [44, 52, 38, 48, 42, 56] as const;

const join = (...parts: (string | false | undefined)[]): string => parts.filter(Boolean).join(' ');

export const resolveVersionListView = ({
  status = 'ready',
  className,
}: VersionListViewInput): VersionListView => ({
  rootClassName: join(versionListClassNames.root, className),
  listClassName: versionListClassNames.list,
  itemClassName: versionListClassNames.item,
  skeletonClassName: versionListClassNames.skeleton,
  skeletonTitleClassName: join(skeletonClassNames.block, versionListClassNames.skeletonTitle),
  skeletonMetaClassName: join(skeletonClassNames.block, versionListClassNames.skeletonMeta),
  errorClassName: versionListClassNames.error,
  errorTitleClassName: versionListClassNames.errorTitle,
  errorTextClassName: versionListClassNames.errorText,
  statusClassName: versionListClassNames.status,
  showList: status === 'ready',
  showSkeleton: status === 'loading',
  showError: status === 'error',
});

export const resolveVersionRowView = ({ selected }: VersionRowViewInput): VersionRowView => ({
  className: join(versionListClassNames.row, selected && versionListClassNames.rowSelected),
  headClassName: versionListClassNames.head,
  titleClassName: versionListClassNames.title,
  metaClassName: versionListClassNames.meta,
  authorClassName: versionListClassNames.author,
});

/**
 * Доступное имя строки: «Версия 12, К. Кузнецова через AI-агента, 12 октября
 * 2026, 14:07, текущая». Метка «AI» на экране — одно слово; словами её говорит
 * `authorBadgeLabel`, как у `Comment`.
 */
export const resolveVersionRowLabel = ({
  title,
  author,
  authorBadge,
  authorBadgeLabel,
  time,
  timeTitle,
  current,
  currentLabel,
}: VersionRowLabelInput): string => {
  const badge = authorBadgeLabel || authorBadge;
  const who = badge ? `${author} ${badge}` : author;
  return [title, who, timeTitle || time, current ? currentLabel : undefined]
    .filter(Boolean)
    .join(', ');
};

/**
 * Куда уходит фокус по клавише: ↑ ↓ — соседняя строка без кольца по кругу (у
 * истории есть начало и конец), Home и End — края. `null` — клавиша не наша.
 */
export const nextVersionIndex = (
  items: readonly VersionListItem[],
  from: number,
  key: string,
): number | null => {
  if (items.length === 0) {
    return null;
  }
  const last = items.length - 1;
  switch (key) {
    case 'ArrowDown':
      return Math.min(Math.max(from, -1) + 1, last);
    case 'ArrowUp':
      return Math.max(from - 1, 0);
    case 'Home':
      return 0;
    case 'End':
      return last;
    default:
      return null;
  }
};

/**
 * Строка, что держит единственную остановку Tab: открытая версия, а если её
 * нет в списке — верхняя.
 */
export const resolveVersionTabIndex = (
  items: readonly VersionListItem[],
  selectedId: string | undefined,
): number => {
  const selected = selectedId === undefined ? -1 : items.findIndex((i) => i.id === selectedId);
  return selected >= 0 ? selected : 0;
};

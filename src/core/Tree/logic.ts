import { skeletonClassNames } from '../Skeleton/classNames';
import { treeClassNames } from './classNames';
import type {
  TreeItem,
  TreeKeyAction,
  TreeRow,
  TreeRowView,
  TreeRowViewInput,
  TreeSize,
  TreeView,
  TreeViewInput,
} from './model/types';

/**
 * Дерево страниц пространства вики (K-19; `WikiTree.dc.html`, WK-03, WK-04,
 * WK-23.1): вложенность без предела, открытая страница подсвечена, путь к ней
 * раскрыт. В DOM ряды плоские — уровень, место и раскрытость несут
 * `aria-level`, `aria-posinset`, `aria-setsize` и `aria-expanded` (APG Tree
 * View); свёрнутые поддеревья не рисуются.
 */

/** Отступ уровня и поле слева ряда: 4 + уровень × шаг (14 у панели, 16 у листа). */
const INDENT_STEP: Record<TreeSize, number> = { md: 14, lg: 16 };
const INDENT_BASE = 4;

export const resolveTreeIndent = (level: number, size: TreeSize = 'md'): number =>
  INDENT_BASE + level * INDENT_STEP[size];

/**
 * Заглушки загрузки (WK-03.8): уровни и ширины полос в % из макета — дерево
 * узнаётся по ступенькам, а не по частоколу одинаковых полос.
 */
export const TREE_SKELETON_ROWS = [
  { level: 0, width: 64 },
  { level: 0, width: 52 },
  { level: 1, width: 58 },
  { level: 2, width: 46 },
  { level: 2, width: 40 },
  { level: 0, width: 60 },
  { level: 0, width: 50 },
] as const;

/** Видимые ряды в порядке обхода: дети раскрытого узла — сразу за ним. */
export const flattenTree = (
  items: readonly TreeItem[],
  expandedIds: readonly string[],
): TreeRow[] => {
  const expanded = new Set(expandedIds);
  const rows: TreeRow[] = [];
  const walk = (level: readonly TreeItem[], depth: number, parentId: string | null): void => {
    level.forEach((item, index) => {
      const hasChildren = Boolean(item.hasChildren || item.children?.length);
      const open = hasChildren && expanded.has(item.id);
      rows.push({
        item,
        level: depth,
        parentId,
        posInSet: index + 1,
        setSize: level.length,
        hasChildren,
        expanded: open,
      });
      if (open && item.children) {
        walk(item.children, depth + 1, item.id);
      }
    });
  };
  walk(items, 0, null);
  return rows;
};

/**
 * Клавиша на ряду (APG Tree View): ↑ ↓ — соседний видимый ряд, Home End —
 * края; → раскрывает свёрнутый узел, у раскрытого ведёт к первому дочернему;
 * ← сворачивает раскрытый, у свёрнутого ведёт к родителю; Enter и пробел
 * открывают страницу. Погашенный ряд не открывается. `null` — клавиша не наша.
 */
export const resolveTreeKey = (
  rows: readonly TreeRow[],
  index: number,
  key: string,
): TreeKeyAction | null => {
  const row = rows[index];
  if (!row) {
    return null;
  }
  const last = rows.length - 1;
  switch (key) {
    case 'ArrowDown':
      return index < last ? { type: 'focus', index: index + 1 } : null;
    case 'ArrowUp':
      return index > 0 ? { type: 'focus', index: index - 1 } : null;
    case 'Home':
      return { type: 'focus', index: 0 };
    case 'End':
      return { type: 'focus', index: last };
    case 'ArrowRight': {
      if (row.hasChildren && !row.expanded) {
        return { type: 'expand', id: row.item.id };
      }
      const child = rows[index + 1];
      return row.expanded && child?.parentId === row.item.id
        ? { type: 'focus', index: index + 1 }
        : null;
    }
    case 'ArrowLeft': {
      if (row.expanded) {
        return { type: 'collapse', id: row.item.id };
      }
      const parent = rows.findIndex((candidate) => candidate.item.id === row.parentId);
      return parent >= 0 ? { type: 'focus', index: parent } : null;
    }
    case 'Enter':
    case ' ':
      return row.item.disabled ? null : { type: 'open', id: row.item.id };
    default:
      return null;
  }
};

/** Ряд с остановкой Tab: открытая страница, если она видна, иначе первый. */
export const resolveTreeTabIndex = (
  rows: readonly TreeRow[],
  selectedId: string | null | undefined,
): number => {
  const selected = selectedId ? rows.findIndex((row) => row.item.id === selectedId) : -1;
  return selected >= 0 ? selected : 0;
};

const join = (...parts: (string | false | undefined)[]): string => parts.filter(Boolean).join(' ');

export const resolveTreeView = ({
  size = 'md',
  addVisibility = 'hover',
  status = 'ready',
  className,
}: TreeViewInput): TreeView => ({
  rootClassName: join(
    treeClassNames.root,
    size === 'lg' && treeClassNames.lg,
    addVisibility === 'always' && treeClassNames.addAlways,
    className,
  ),
  treeClassName: treeClassNames.tree,
  skeletonClassName: treeClassNames.skeleton,
  skeletonRowClassName: treeClassNames.skeletonRow,
  skeletonCellClassName: join(skeletonClassNames.block, treeClassNames.skeletonCell),
  skeletonLineClassName: join(skeletonClassNames.block, treeClassNames.skeletonLine),
  errorClassName: treeClassNames.error,
  errorTitleClassName: treeClassNames.errorTitle,
  errorTextClassName: treeClassNames.errorText,
  statusClassName: treeClassNames.status,
  footerClassName: treeClassNames.footer,
  addRootClassName: treeClassNames.addRoot,
  showTree: status === 'ready',
  showSkeleton: status === 'loading',
  showError: status === 'error',
});

export const resolveTreeRowView = ({
  selected,
  disabled = false,
  expanded,
}: TreeRowViewInput): TreeRowView => ({
  className: join(
    treeClassNames.row,
    selected && treeClassNames.rowSelected,
    disabled && treeClassNames.rowDisabled,
  ),
  toggleCellClassName: treeClassNames.toggleCell,
  toggleClassName: join(treeClassNames.toggle, expanded && treeClassNames.toggleOpen),
  labelClassName: treeClassNames.label,
  titleClassName: treeClassNames.title,
  noteClassName: treeClassNames.note,
  addClassName: treeClassNames.add,
});

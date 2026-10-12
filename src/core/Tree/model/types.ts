/**
 * Страница в дереве пространства (K-19). Дети — уже загруженные: дерево вики
 * читается по уровням (ADR-067, решение 4), и у свёрнутого узла их может ещё
 * не быть — тогда шеврон рисует `hasChildren`.
 */
export interface TreeItem {
  /** Ключ ряда и аргумент колбэков. */
  id: string;
  /** Название целиком: на экране режется многоточием, в имени ряда — полностью. */
  label: string;
  /** Есть дочерние страницы — шеврон раскрытия, даже пока их не загрузили. */
  hasChildren?: boolean;
  /** Загруженные дочерние страницы. */
  children?: readonly TreeItem[];
  /** Погашена: название --sub, не открывается, без «+» (окно переноса, WK-23.1). */
  disabled?: boolean;
  /** Вторая строка 11.5 --sub: «Перемещаемая страница». */
  note?: string;
}

/** Ряд дерева: плоский список видимых узлов в порядке обхода. */
export interface TreeRow {
  item: TreeItem;
  /** Уровень от нуля; в `aria-level` — на единицу больше. */
  level: number;
  parentId: string | null;
  /** Место среди соседей с единицы и их число — `aria-posinset`, `aria-setsize`. */
  posInSet: number;
  setSize: number;
  hasChildren: boolean;
  expanded: boolean;
}

/** Что делает клавиша на ряду (APG Tree View). */
export type TreeKeyAction =
  | { type: 'focus'; index: number }
  | { type: 'expand'; id: string }
  | { type: 'collapse'; id: string }
  | { type: 'open'; id: string };

/** `md` — панель и шторка (ряд 30, 13.5, шаг 14, «+» 24); `lg` — лист 375 (44, 15, 16, 36). */
export type TreeSize = 'md' | 'lg';

/** `hover` — «+» под курсором и в фокусе ряда (панель 1440); `always` — всегда (шторка, лист). */
export type TreeAddVisibility = 'hover' | 'always';

/** `ready`, `loading` — заглушки рядов, `error` — блок сбоя с «Повторить». */
export type TreeStatus = 'ready' | 'loading' | 'error';

export interface TreeViewInput {
  size?: TreeSize;
  addVisibility?: TreeAddVisibility;
  status?: TreeStatus;
  className?: string;
}

export interface TreeView {
  rootClassName: string;
  treeClassName: string;
  skeletonClassName: string;
  skeletonRowClassName: string;
  skeletonCellClassName: string;
  skeletonLineClassName: string;
  errorClassName: string;
  errorTitleClassName: string;
  errorTextClassName: string;
  statusClassName: string;
  footerClassName: string;
  addRootClassName: string;
  showTree: boolean;
  showSkeleton: boolean;
  showError: boolean;
}

export interface TreeRowViewInput {
  selected: boolean;
  disabled?: boolean;
  expanded: boolean;
}

export interface TreeRowView {
  className: string;
  toggleClassName: string;
  toggleCellClassName: string;
  labelClassName: string;
  titleClassName: string;
  noteClassName: string;
  addClassName: string;
}

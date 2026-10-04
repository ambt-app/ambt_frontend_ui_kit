/** Форма повторяет макет Skeleton → Shape (Board Tile / Kanban Card / Table Row). */
export type SkeletonShape = 'board-tile' | 'kanban-card' | 'table-row';

/** Всё, что нужно ядру для расчёта вида скелета, без типов конкретного фреймворка. */
export interface SkeletonViewInput {
  shape?: SkeletonShape;
  className?: string;
}

/**
 * Готовые классы заглушек: ключ — слой макета, значение — базовый класс с модификаторами.
 * Складывает их ядро, а не адаптеры: иначе React и Vue собирали бы одни и те же строки
 * каждый по-своему, и набор модификаторов расходился бы незаметно для тестов.
 */
export interface SkeletonBlockClassNames {
  /* Board Tile */
  title: string;
  prefix: string;
  meta: string;
  date: string;
  /* Kanban Card */
  key: string;
  line: string;
  lineShort: string;
  assigneeAvatar: string;
  assignee: string;
  /* Table Row */
  avatar: string;
  name: string;
  role: string;
  joined: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SkeletonView {
  className: string;
  /** По форме адаптер выбирает разметку: содержимое каждой из них задано макетом. */
  shape: SkeletonShape;
  /** Обёртка верхнего блока плитки доски (без неё дата не прижмётся к низу). */
  topClassName: string;
  /** Строка чипов внутри `top`. */
  rowClassName: string;
  /** Распорка строки таблицы: не заглушка, поэтому и не пульсирует. */
  spacerClassName: string;
  blockClassNames: SkeletonBlockClassNames;
  /** Всегда `true`: о загрузке сообщает контейнер, а не каждая заглушка в списке. */
  ariaHidden: true;
}

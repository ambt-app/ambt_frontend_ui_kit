/** Форма повторяет Figma Skeleton → Shape (Board Tile / Kanban Card / Table Row). */
export type SkeletonShape = 'board-tile' | 'kanban-card' | 'table-row';

/** Всё, что нужно ядру для расчёта вида скелета, без типов конкретного фреймворка. */
export interface SkeletonViewInput {
  shape?: SkeletonShape;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SkeletonView {
  className: string;
  /** Базовый класс заглушки; модификаторы размера адаптер берёт из `skeletonClassNames`. */
  blockClassName: string;
  /** По форме адаптер выбирает разметку: содержимое каждой из них задано макетом. */
  shape: SkeletonShape;
  /** Всегда `true`: о загрузке сообщает контейнер, а не каждая заглушка в списке. */
  ariaHidden: true;
}

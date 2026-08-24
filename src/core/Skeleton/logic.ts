import { skeletonClassNames } from './classNames';
import type { SkeletonShape, SkeletonView, SkeletonViewInput } from './model/types';

const shapeClass: Record<SkeletonShape, string> = {
  'board-tile': skeletonClassNames.boardTile,
  'kanban-card': skeletonClassNames.kanbanCard,
  'table-row': skeletonClassNames.tableRow,
};

export const resolveSkeletonView = ({
  shape = 'board-tile',
  className,
}: SkeletonViewInput): SkeletonView => ({
  className: [skeletonClassNames.root, shapeClass[shape], className].filter(Boolean).join(' '),
  blockClassName: skeletonClassNames.block,
  shape,
  // Скелет декоративен: он повторяет геометрию будущего контента, но ничего не значит.
  // Про загрузку сообщает контейнер (aria-busy или Spinner с role="status") — иначе
  // список из десяти скелетов десять раз произнесёт «загрузка».
  ariaHidden: true,
});

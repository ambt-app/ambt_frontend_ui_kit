import { skeletonClassNames } from './classNames';
import type {
  SkeletonBlockClassNames,
  SkeletonShape,
  SkeletonView,
  SkeletonViewInput,
} from './model/types';

const shapeClass: Record<SkeletonShape, string> = {
  'board-tile': skeletonClassNames.boardTile,
  'kanban-card': skeletonClassNames.kanbanCard,
  'table-row': skeletonClassNames.tableRow,
};

const block = (...modifiers: string[]): string =>
  [skeletonClassNames.block, ...modifiers].join(' ');

/**
 * Считается один раз на модуль: набор заглушек задан макетом и от пропов не зависит,
 * а `resolveSkeletonView` вызывается на каждый рендер каждого скелета в списке.
 * Радиус, отличный от базового, тоже здесь: чипы — `pill`, аватар — `circle`.
 */
const blockClassNames: SkeletonBlockClassNames = {
  title: block(skeletonClassNames.blockTitle),
  prefix: block(skeletonClassNames.blockPrefix, skeletonClassNames.blockPill),
  meta: block(skeletonClassNames.blockMeta, skeletonClassNames.blockPill),
  date: block(skeletonClassNames.blockDate),
  key: block(skeletonClassNames.blockKey),
  line: block(skeletonClassNames.blockLine),
  lineShort: block(skeletonClassNames.blockLineShort),
  assigneeAvatar: block(skeletonClassNames.blockAssigneeAvatar),
  assignee: block(skeletonClassNames.blockAssignee),
  avatar: block(skeletonClassNames.blockAvatar, skeletonClassNames.blockCircle),
  name: block(skeletonClassNames.blockName),
  role: block(skeletonClassNames.blockRole, skeletonClassNames.blockPill),
  joined: block(skeletonClassNames.blockJoined),
};

export const resolveSkeletonView = ({
  shape = 'board-tile',
  className,
}: SkeletonViewInput): SkeletonView => ({
  className: [skeletonClassNames.root, shapeClass[shape], className].filter(Boolean).join(' '),
  shape,
  topClassName: skeletonClassNames.top,
  rowClassName: skeletonClassNames.row,
  spacerClassName: skeletonClassNames.spacer,
  blockClassNames,
  // Скелет декоративен: он повторяет геометрию будущего контента, но ничего не значит.
  // Про загрузку сообщает контейнер (aria-busy или Spinner с role="status") — иначе
  // список из десяти скелетов десять раз произнесёт «загрузка».
  ariaHidden: true,
});

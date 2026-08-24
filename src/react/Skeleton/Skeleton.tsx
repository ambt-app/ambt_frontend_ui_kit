import type { FC, ReactNode } from 'react';
import {
  skeletonClassNames as cn,
  resolveSkeletonView,
  type SkeletonShape,
} from '../../core/Skeleton';
import type { SkeletonProps } from './model/types';

// Не своя логика классов, а склейка готовых имён из ядра: набор модификаторов
// у каждой заглушки постоянный и целиком задан макетом.
const block = (...modifiers: string[]): string => [cn.block, ...modifiers].join(' ');

/** Плитка доски: название, префикс ключа со счётчиком, дата обновления. */
const boardTile: ReactNode = (
  <>
    <div className={cn.top}>
      <div className={block(cn.blockTitle)} />
      <div className={cn.row}>
        <div className={block(cn.blockPrefix, cn.blockPill)} />
        <div className={block(cn.blockMeta, cn.blockPill)} />
      </div>
    </div>
    <div className={block(cn.blockDate)} />
  </>
);

/** Карточка канбана: ключ задачи, две строки заголовка, исполнитель. */
const kanbanCard: ReactNode = (
  <>
    <div className={block(cn.blockKey)} />
    <div className={block(cn.blockLine)} />
    <div className={block(cn.blockLineShort)} />
    <div className={block(cn.blockAssignee)} />
  </>
);

/** Строка участников: аватар, имя, роль и дата вступления у правого края. */
const tableRow: ReactNode = (
  <>
    <div className={block(cn.blockAvatar, cn.blockCircle)} />
    <div className={block(cn.blockName)} />
    <div className={block(cn.blockRole, cn.blockPill)} />
    <div className={cn.spacer} />
    <div className={block(cn.blockJoined)} />
  </>
);

const shapeContent: Record<SkeletonShape, ReactNode> = {
  'board-tile': boardTile,
  'kanban-card': kanbanCard,
  'table-row': tableRow,
};

export const Skeleton: FC<SkeletonProps> = ({ shape = 'board-tile', className, ...rest }) => {
  const view = resolveSkeletonView({ shape, className });

  return (
    <div {...rest} className={view.className} aria-hidden={view.ariaHidden}>
      {shapeContent[view.shape]}
    </div>
  );
};

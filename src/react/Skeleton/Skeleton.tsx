import type { FC, ReactNode } from 'react';
import { resolveSkeletonView, type SkeletonShape, type SkeletonView } from '../../core';
import type { SkeletonProps } from './model/types';

/** Плитка доски: название, префикс ключа со счётчиком, дата обновления. */
const boardTile = (view: SkeletonView): ReactNode => (
  <>
    <div className={view.topClassName}>
      <div className={view.blockClassNames.title} />
      <div className={view.rowClassName}>
        <div className={view.blockClassNames.prefix} />
        <div className={view.blockClassNames.meta} />
      </div>
    </div>
    <div className={view.blockClassNames.date} />
  </>
);

/** Карточка канбана: ключ задачи, две строки заголовка, плашка и имя
 * исполнителя одной строкой. */
const kanbanCard = (view: SkeletonView): ReactNode => (
  <>
    <div className={view.blockClassNames.key} />
    <div className={view.blockClassNames.line} />
    <div className={view.blockClassNames.lineShort} />
    <div className={view.rowClassName}>
      <div className={view.blockClassNames.assigneeAvatar} />
      <div className={view.blockClassNames.assignee} />
    </div>
  </>
);

/** Строка участников: аватар, имя, роль и дата вступления у правого края. */
const tableRow = (view: SkeletonView): ReactNode => (
  <>
    <div className={view.blockClassNames.avatar} />
    <div className={view.blockClassNames.name} />
    <div className={view.blockClassNames.role} />
    <div className={view.spacerClassName} />
    <div className={view.blockClassNames.joined} />
  </>
);

const shapeContent: Record<SkeletonShape, (view: SkeletonView) => ReactNode> = {
  'board-tile': boardTile,
  'kanban-card': kanbanCard,
  'table-row': tableRow,
};

export const Skeleton: FC<SkeletonProps> = ({ shape = 'board-tile', className, ...rest }) => {
  const view = resolveSkeletonView({ shape, className });

  // `rest` идёт первым: aria-hidden и class считает ядро, и перетереть их снаружи нельзя.
  return (
    <div {...rest} className={view.className} aria-hidden={view.ariaHidden}>
      {shapeContent[view.shape](view)}
    </div>
  );
};

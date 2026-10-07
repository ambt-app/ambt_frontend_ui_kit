import type { FC } from 'react';
import { resolveProgressView } from '../../core';
import type { ProgressProps } from './model/types';

/**
 * Полоса прогресса из трёх отрезков (K-12, страница 08 проекта Claude Design):
 * прогресс эпика по категориям колонок. Vue-адаптера нет намеренно: новые роли
 * K-12…K-16 — только React (план серии ADR-062…065, «Миноры кита»), и вторая
 * реализация жила бы без потребителя.
 */
export const Progress: FC<ProgressProps> = ({ done, inProgress, todo, className, ...rest }) => {
  const view = resolveProgressView({ done, inProgress, todo, className });

  // Ноль задач — полосы нет вовсе: пустая серая дорожка читалась бы как «0 % готово».
  if (!view.visible) {
    return null;
  }

  // `rest` идёт первым: роль и класс считает ядро, и перетереть их снаружи нельзя.
  return (
    <div {...rest} className={view.className} role={view.role}>
      {view.segments.map((segment) => (
        <span key={segment.kind} className={segment.className} style={{ flexGrow: segment.grow }} />
      ))}
    </div>
  );
};

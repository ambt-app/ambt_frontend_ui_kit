import type { HTMLAttributes } from 'react';
import type { SkeletonShape } from '../../../core/Skeleton';

export type { SkeletonShape };

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * Форма заглушки (зеркало оси Shape макета). По умолчанию `board-tile`.
   * Содержимое каждой формы задано макетом, поэтому детей у скелета нет.
   *
   * Сам скелет декоративен и скрыт от скринридера: про загрузку сообщает контейнер
   * (`aria-busy` на области или `Spinner` с `role="status"`), иначе список из десяти
   * скелетов десять раз произнесёт «загрузка».
   */
  shape?: SkeletonShape;
}

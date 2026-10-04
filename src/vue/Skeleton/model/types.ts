import type { SkeletonShape } from '../../../core/Skeleton';

export type { SkeletonShape };

export interface SkeletonProps {
  /**
   * Форма заглушки (зеркало оси Shape макета). По умолчанию `board-tile`.
   * Содержимое каждой формы задано макетом, поэтому слотов у скелета нет.
   *
   * Сам скелет декоративен и скрыт от скринридера: про загрузку сообщает контейнер
   * (`aria-busy` на области или `Spinner` с `role="status"`), иначе список из десяти
   * скелетов десять раз произнесёт «загрузка».
   */
  shape?: SkeletonShape;
}

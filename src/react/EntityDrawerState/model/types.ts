import type { HTMLAttributes, ReactNode } from 'react';
import type { EntityDrawerStateKind } from '../../../core';

export type { EntityDrawerStateKind };

export interface EntityDrawerStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Что показать: загрузка, «Нет доступа», «Удалено», сбой, бывший участник. */
  state: EntityDrawerStateKind;
  /**
   * Заголовок состояния. Кит без словаря — по умолчанию английский:
   * `Loading`, `No access`, `Deleted`, `Couldn't load`, `Former member`.
   */
  title?: string;
  /** Пояснение под заголовком. Без названия и сырого id сущности (ADR-074, решение 5). */
  description?: ReactNode;
  /** Закрыть шторку. Есть — сверху справа «Закрыть ✕»: панель `flush`, шапки кита нет. */
  onClose?: () => void;
  /** Видимая подпись кнопки закрытия. По умолчанию `Close`. */
  closeLabel?: string;
  /** Повторить загрузку — кнопка только у `error`. */
  onRetry?: () => void;
  /** Подпись «Повторить». По умолчанию `Retry`. */
  retryLabel?: string;
}

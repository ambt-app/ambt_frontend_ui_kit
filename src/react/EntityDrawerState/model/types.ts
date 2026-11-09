import type { HTMLAttributes, ReactNode } from 'react';
import type { EntityDrawerStateKind, EntityDrawerStateShape } from '../../../core';

export type { EntityDrawerStateKind, EntityDrawerStateShape };

export interface EntityDrawerStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Что показать: загрузка, нет доступа, удалено, в корзине, сбой, пусто (K-43). */
  state: EntityDrawerStateKind;
  /**
   * Заголовок панели. Кит без словаря — по умолчанию английский: `No access`,
   * `Deleted`, `In trash`, `Couldn't load`, `Empty`; у загрузки — имя для
   * скринридера, `Loading`.
   */
  title?: string;
  /** Строка под заголовком, 13 --sub; без названия, сырого id и кода ответа. */
  description?: ReactNode;
  /** Скелет шапки при загрузке. По умолчанию `task`. */
  shape?: EntityDrawerStateShape;
  /** Закрыть шторку. Есть — в шапке «Закрыть ✕»: панель `flush`, шапки кита нет. */
  onClose?: () => void;
  /** Видимая подпись закрытия. По умолчанию `Close`. */
  closeLabel?: string;
  /** Повторить загрузку — кнопка у `error`. */
  onRetry?: () => void;
  /** Подпись «Повторить». По умолчанию `Retry`. */
  retryLabel?: string;
  /**
   * Своё одно действие вместо «Повторить» — «Открыть в вики» у страницы в
   * корзине (кнопка кита `secondary`).
   */
  action?: ReactNode;
  /**
   * Шапка сущности над панелью (WK-32.10, WK-32.15): у страницы в корзине с
   * «Открыть в вики» и у пустой страницы — пространство, заголовок, автор.
   * Встаёт слева от «Закрыть ✕»; без неё в шапке только «Закрыть».
   */
  header?: ReactNode;
  /**
   * `false` — состояние внутри `EntityDrawerFrame` (K-48): только скелет шапки
   * или `header` и панель, без своих полей, «Закрыть ✕» и прокрутки — их держит
   * рама. `onClose` тогда не рисуется. По умолчанию `true` — своя раскладка
   * в панели `flush`.
   */
  framed?: boolean;
}

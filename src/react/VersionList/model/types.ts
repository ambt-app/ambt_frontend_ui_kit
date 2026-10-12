import type { HTMLAttributes } from 'react';
import type { VersionListItem, VersionListStatus } from '../../../core';

export type { VersionListItem, VersionListStatus };

export interface VersionListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** Версии сверху вниз — от новой к старой. */
  items: readonly VersionListItem[];
  /** Доступное имя списка: «История версий». */
  label: string;
  /** Открытая версия: подложка --s2, маркер слева и `aria-current`. */
  selectedId?: string;
  /** Открыть версию: нажатие, Enter или пробел на строке. */
  onSelect?: (id: string) => void;
  /** `ready`, `loading` — заглушки, `error` — блок сбоя. По умолчанию `ready`. */
  status?: VersionListStatus;
  /** Плашка верхней версии. Умолчание кита английское. По умолчанию: `current`. */
  currentLabel?: string;
  /** Подпись загрузки для скринридера. По умолчанию: `Loading…`. */
  loadingLabel?: string;
  /** Заголовок сбоя. По умолчанию: `Could not load the history`. */
  errorTitle?: string;
  /** Пояснение сбоя. По умолчанию: `Check the connection and try again.`. */
  errorText?: string;
  /** Кнопка сбоя. По умолчанию: `Retry`. */
  retryLabel?: string;
  /** Повторить загрузку. Без него кнопки нет. */
  onRetry?: () => void;
}

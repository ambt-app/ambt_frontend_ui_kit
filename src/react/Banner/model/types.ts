import type { HTMLAttributes, ReactNode } from 'react';
import type { BannerTone } from '../../../core';

export type { BannerTone };

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Тон (зеркало оси Tone макета). По умолчанию `info`. */
  tone?: BannerTone;
  /** Заголовок в одну строку. */
  title?: ReactNode;
  /** Пояснение под заголовком. */
  description?: ReactNode;
  /** Иконка слева; без неё баннер остаётся валидным. */
  icon?: ReactNode;
  /** Действие справа — обычно `Button` размера `small`. */
  action?: ReactNode;
}

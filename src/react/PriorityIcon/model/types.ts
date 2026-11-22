import type { SVGAttributes } from 'react';
import type { PriorityIconSize, PriorityLevel } from '../../../core';

export type { PriorityIconSize, PriorityLevel };

export interface PriorityIconProps
  extends Omit<SVGAttributes<SVGSVGElement>, 'role' | 'children' | 'aria-label' | 'aria-hidden'> {
  /**
   * Уровень приоритета (ADR-077). `null` / `undefined` — «без приоритета»:
   * компонент ничего не рисует и места не держит.
   */
  level?: PriorityLevel | null;
  /** 16 (по умолчанию) — карточка доски; 15 — рядом с подписью; 12 — плотные строки. */
  size?: PriorityIconSize;
  /**
   * Доступное имя одиночного значка — `role="img"`: «Приоритет: Высокий».
   * Умолчание кита английское («Priority: High») — передавайте своё из i18n.
   */
  label?: string;
  /**
   * Значок рядом с видимой подписью уровня (шторка, списки выбора, фильтры) —
   * `aria-hidden`, имя несёт подпись. По умолчанию `false`.
   */
  decorative?: boolean;
}

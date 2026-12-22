import type { FC } from 'react';
import { resolveCountBadgeView } from '../../core';
import type { CountBadgeProps } from './model/types';

/**
 * Значок-счётчик. Декоративный: `aria-hidden` по умолчанию, потому что число называет владелец
 * значка («Чат, непрочитанных: 9» у пункта рейла, ADR-105; CH-10.3). Значку, который стоит сам
 * по себе, потребитель возвращает имя через `aria-hidden={false}` и `aria-label`.
 */
export const CountBadge: FC<CountBadgeProps> = ({ count, ringed = false, className, ...rest }) => {
  const view = resolveCountBadgeView({ count, ringed, className });

  if (view.hidden) {
    return null;
  }

  return (
    // Раньше `rest`: потребитель вправе вернуть значку имя.
    <span aria-hidden="true" {...rest} className={view.className}>
      {view.label}
    </span>
  );
};

import {
  PriorityHighestIcon,
  PriorityHighIcon,
  PriorityLowestIcon,
  PriorityLowIcon,
  PriorityMediumIcon,
} from '@ambt-app/icons/react';
import type { FC, SVGProps } from 'react';
import { defaultPriorityIconLabel, type PriorityLevel, resolvePriorityIconView } from '../../core';
import type { PriorityIconProps } from './model/types';

const icons: Record<PriorityLevel, FC<SVGProps<SVGSVGElement>>> = {
  highest: PriorityHighestIcon,
  high: PriorityHighIcon,
  medium: PriorityMediumIcon,
  low: PriorityLowIcon,
  lowest: PriorityLowestIcon,
};

/**
 * Значок приоритета задачи (K-54; ADR-077, решения 1 и 8): пять форм, цвет из
 * токенов кита. Без уровня — ничего. Одиночный — `role="img"` с именем
 * «Приоритет: …»; рядом с подписью — `decorative`, `aria-hidden`.
 */
export const PriorityIcon: FC<PriorityIconProps> = ({
  level,
  size = 16,
  label,
  decorative = false,
  className,
  ...rest
}) => {
  const view = resolvePriorityIconView({ level, size, className });
  if (!view.level) {
    return null;
  }
  const Icon = icons[view.level];
  if (decorative) {
    return <Icon {...rest} className={view.className} focusable="false" aria-hidden="true" />;
  }
  return (
    <Icon
      {...rest}
      className={view.className}
      focusable="false"
      role="img"
      aria-hidden={undefined}
      aria-label={label ?? defaultPriorityIconLabel(view.level)}
    />
  );
};

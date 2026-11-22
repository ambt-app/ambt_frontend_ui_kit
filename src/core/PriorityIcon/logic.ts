import { priorityIconClassNames } from './classNames';
import type {
  PriorityIconSize,
  PriorityIconView,
  PriorityIconViewInput,
  PriorityLevel,
} from './model/types';

/** Пять уровней по убыванию (ADR-077, решение 1) — порядок списков выбора и фильтров. */
export const PRIORITY_LEVELS: readonly PriorityLevel[] = Object.freeze([
  'highest',
  'high',
  'medium',
  'low',
  'lowest',
]);

export const isPriorityLevel = (value: unknown): value is PriorityLevel =>
  typeof value === 'string' && (PRIORITY_LEVELS as readonly string[]).includes(value);

const sizeClass: Record<PriorityIconSize, string> = {
  12: priorityIconClassNames.size12,
  15: priorityIconClassNames.size15,
  16: priorityIconClassNames.size16,
};

/**
 * Значок приоритета (K-54; ADR-077, решения 1 и 8). Уровни различаются формой,
 * цвет — второй признак: Наивысший и Высокий — --err, Средний — --warn, Низкий
 * и Наименьший — --sub. Без уровня (или с неизвестным значением) — ничего.
 */
export const resolvePriorityIconView = ({
  level,
  size = 16,
  className,
}: PriorityIconViewInput): PriorityIconView => {
  const known = isPriorityLevel(level) ? level : null;
  return {
    visible: known !== null,
    level: known,
    className: [
      priorityIconClassNames.root,
      known && priorityIconClassNames[known],
      sizeClass[size] ?? priorityIconClassNames.size16,
      className,
    ]
      .filter(Boolean)
      .join(' '),
  };
};

const defaultLevelNames: Record<PriorityLevel, string> = {
  highest: 'Highest',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  lowest: 'Lowest',
};

/**
 * Доступное имя значка по умолчанию — «Priority: High». Кит говорит
 * по-английски; потребитель передаёт своё из i18n («Приоритет: Высокий»).
 */
export const defaultPriorityIconLabel = (level: PriorityLevel): string =>
  `Priority: ${defaultLevelNames[level]}`;

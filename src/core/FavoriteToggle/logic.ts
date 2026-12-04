import { favoriteToggleClassNames as c } from './classNames';
import type {
  FavoriteToggleVariant,
  FavoriteToggleView,
  FavoriteToggleViewInput,
} from './model/types';

/**
 * Звезда избранного (ADR-084, решения 6–8, ADR-031 р. 2; кадры NF-23): кнопка,
 * имя которой — действие по состоянию («В избранное» / «Убрать из избранного»). Два потребителя — вики и трекер, поэтому цвет
 * отмеченной (--accT) и пара значков живут в ките. Тексты и запросы — у
 * потребителя.
 */
const variantClass: Record<FavoriteToggleVariant, string> = {
  'ghost-compact': c.ghostCompact,
  'ghost-list': c.ghostList,
  ghost: c.ghost,
  outline: c.outline,
};

const iconSize: Record<FavoriteToggleVariant, number> = {
  'ghost-compact': 18,
  'ghost-list': 18,
  ghost: 20,
  outline: 16,
};

export const resolveFavoriteToggleView = ({
  pressed,
  variant = 'ghost-compact',
  reveal = false,
  className,
}: FavoriteToggleViewInput): FavoriteToggleView => ({
  className: [
    c.root,
    variantClass[variant],
    pressed ? c.pressed : null,
    // В рамке (шторка) звезда видна всегда: ни один кадр её не прячет, а цвет
    // проявления --sub разошёлся бы с --ink неотмеченной в рамке.
    reveal && !pressed && variant !== 'outline' ? c.reveal : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  iconSize: iconSize[variant],
});

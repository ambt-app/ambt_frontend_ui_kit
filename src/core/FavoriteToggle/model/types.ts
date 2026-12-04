/**
 * Вид звезды по месту (NF-23):
 * - `ghost-compact` — без рамки, 28, значок 18: карточка доски;
 * - `ghost-list` — без рамки, 32, значок 18: менеджер сохранённых фильтров;
 * - `ghost` — без рамки, 32, значок 20: шапка доски;
 * - `outline` — рамка --line, 30, значок 16: шторка задачи, рядом с «Следить».
 *
 * На узком экране (≤ 767) у всех — цель касания 44, значок прежний.
 */
export type FavoriteToggleVariant = 'ghost-compact' | 'ghost-list' | 'ghost' | 'outline';

export interface FavoriteToggleViewInput {
  pressed: boolean;
  variant?: FavoriteToggleVariant;
  /** Неотмеченная видна только при наведении на `revealHost` и в фокусе. Только у ghost-видов. */
  reveal?: boolean;
  className?: string;
}

export interface FavoriteToggleView {
  className: string;
  /** Размер значка, px: 18, 20 или 16. */
  iconSize: number;
}

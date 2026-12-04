import { StarFilledIcon, StarIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveFavoriteToggleView } from '../../core';
import type { FavoriteToggleProps } from './model/types';

/**
 * Звезда избранного (ADR-084, р. 6 и 7; ADR-031, р. 2; NF-23). Логика — в ядре
 * (`core/FavoriteToggle`), здесь — разметка: `<button aria-pressed>` со
 * значком `StarIcon` / `StarFilledIcon`, имя — из `addLabel` / `removeLabel`.
 */
export const FavoriteToggle: FC<FavoriteToggleProps> = ({
  pressed,
  onPressedChange,
  addLabel = 'Add to favorites',
  removeLabel = 'Remove from favorites',
  variant = 'ghost-compact',
  reveal = false,
  className,
  onClick,
  ...rest
}) => {
  const view = resolveFavoriteToggleView({ pressed, variant, reveal, className });
  const Icon = pressed ? StarFilledIcon : StarIcon;

  return (
    <button
      {...rest}
      type="button"
      className={view.className}
      aria-pressed={pressed}
      aria-label={pressed ? removeLabel : addLabel}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          onPressedChange?.(!pressed);
        }
      }}
    >
      <Icon width={view.iconSize} height={view.iconSize} aria-hidden="true" />
    </button>
  );
};

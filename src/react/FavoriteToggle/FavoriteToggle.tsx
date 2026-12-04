import { StarFilledIcon, StarIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveFavoriteToggleView } from '../../core';
import type { FavoriteToggleProps } from './model/types';

/**
 * Звезда избранного (ADR-084, р. 6 и 7; ADR-031, р. 2; NF-23). Логика — в ядре
 * (`core/FavoriteToggle`), здесь — разметка: `<button>` со значком `StarIcon` /
 * `StarFilledIcon`, имя — действие по состоянию: `addLabel` / `removeLabel`.
 * `aria-pressed` нет: по APG у переключателя либо постоянное имя с
 * `aria-pressed`, либо меняющееся имя без него, иначе читалка скажет
 * «Убрать из избранного, нажата» (решение координатора 05.12, ADR-084 р. 8).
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

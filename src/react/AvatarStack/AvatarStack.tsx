import type { FC } from 'react';
import {
  resolveAvatarStackLabel,
  resolveAvatarStackLayout,
  resolveAvatarStackView,
} from '../../core';
import { Avatar } from '../Avatar';
import type { AvatarStackProps } from './model/types';

/**
 * Стопка аватаров «+N» (K-13): наблюдатели в шапке шторки задачи (NF-08). Логика —
 * в ядре (`core/AvatarStack`), здесь — разметка.
 *
 * Плашки скрыты от скринридера: имя стопки — подпись и имена людей
 * («Наблюдатели: К. Кузнецова, Д. Соколова, М. Орлов и ещё 2»). С `onClick` —
 * кнопка с этим именем, без него — `role="img"`. Пустая стопка с `emptyText` —
 * видимый текст («Никто не следит»).
 */
export const AvatarStack: FC<AvatarStackProps> = ({
  people,
  max,
  size = 26,
  ring,
  label,
  emptyText,
  formatOverflow,
  onClick,
  className,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const interactive = Boolean(onClick);
  const view = resolveAvatarStackView({ size, ring, interactive, className });
  const { visible, overflow } = resolveAvatarStackLayout({ count: people.length, max });
  const name =
    ariaLabel ??
    resolveAvatarStackLabel({
      names: people.map((person) => person.name),
      label,
      max,
      emptyText,
      formatOverflow,
    });

  const content =
    people.length === 0 ? (
      emptyText ? (
        <span className={view.emptyClassName}>{emptyText}</span>
      ) : null
    ) : (
      <>
        {people.slice(0, visible).map((person, index) => (
          <Avatar
            key={person.id ?? index}
            className={view.itemClassName}
            size={size}
            tone={person.former ? 'former' : 'primary'}
            src={person.src}
            aria-hidden="true"
          >
            {person.former ? undefined : person.initials}
          </Avatar>
        ))}
        {overflow > 0 ? (
          <span className={view.moreClassName} aria-hidden="true">
            +{overflow}
          </span>
        ) : null}
      </>
    );

  if (interactive) {
    return (
      <button
        {...rest}
        type="button"
        className={view.className}
        aria-label={name || undefined}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  // Пустая стопка без кнопки — просто текст: его и прочтёт скринридер.
  if (people.length === 0) {
    return content ? (
      <span {...rest} className={view.className}>
        {content}
      </span>
    ) : null;
  }

  return (
    <span {...rest} className={view.className} role="img" aria-label={name || undefined}>
      {content}
    </span>
  );
};

import { ArrowIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { hasContent, resolveSelectButtonView } from '../../core';
import type { SelectButtonProps } from './model/types';

/**
 * Кнопка-поле «подпись: значение ▾» в облике `Select`, открывающая меню (K-52):
 * селект «Сортировка» раздела «Задачи» (ADR-075 р. 10). Меню она не открывает
 * сама — лишь триггер и якорь `Menu`: щелчок уходит в `onClick`, открытость
 * приходит обратно `expanded`.
 */
export const SelectButton: FC<SelectButtonProps> = ({
  prefix,
  children,
  size = 'default',
  active = false,
  expanded = false,
  className,
  ref,
  ...rest
}) => {
  const view = resolveSelectButtonView({
    size,
    active,
    expanded,
    hasPrefix: hasContent(prefix),
    className,
  });

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      className={view.className}
      aria-haspopup="menu"
      aria-expanded={view.ariaExpanded}
    >
      {/* Пробел после подписи — имени кнопки: зазор рисует flex, а без пробела
          скринридер прочёл бы «Сортировка:Название». */}
      {view.showPrefix ? <span className={view.prefixClassName}>{prefix}</span> : null}
      {view.showPrefix ? ' ' : null}
      <span className={view.valueClassName}>{children}</span>
      <ArrowIcon className={view.caretClassName} aria-hidden="true" focusable="false" />
    </button>
  );
};

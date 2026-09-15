import { ArrowIcon } from '@ambt-app/icons/react';
import { type FC, useContext } from 'react';
import { hasContent, resolveMenuItemView } from '../../core';
import { ActionSheetItem } from '../ActionSheet';
import { PopupItem } from '../Popup';
import { MenuPresentationContext } from './lib/MenuPresentationContext';
import type { MenuItemProps } from './model/types';

/**
 * Пункт меню. Оформление не своё: в панели это `PopupItem`, в листе снизу —
 * `ActionSheetItem`; пункт только выбирает, кого нарисовать, по виду меню.
 *
 * Точка, счётчик и ключ живут только в панели — у пункта листа таких слотов нет,
 * и меню трекера в листе их тоже не рисовало. Подсказка второй строкой (`hint`)
 * — у обоих видов: погашенный пункт объясняет причину и на телефоне, где
 * всплывающий `title` не показать.
 *
 * Погашенный пункт (`disabled`) остаётся в фокусе — `focusableWhenDisabled` у
 * обоих видов: `aria-disabled` вместо нативного `disabled`, стрелки встают и на
 * него, а щелчок и Enter/пробел его не выбирают и меню не закрывают (решение
 * владельца 14.09, WAI-ARIA APG). Так в панели и в листе, у меню от якоря и в
 * точке: разметка пункта от способа открытия не зависит, клавиатуры у меню в
 * точке нет и так.
 */
export const MenuItem: FC<MenuItemProps> = ({
  submenu = false,
  tone = 'normal',
  icon,
  dot,
  counter,
  keyLabel,
  trailing,
  hint,
  children,
  ...rest
}) => {
  const presentation = useContext(MenuPresentationContext);
  const view = resolveMenuItemView({ submenu, hasTrailing: hasContent(trailing) });
  const slot = view.showChevron ? (
    <ArrowIcon aria-hidden className={view.chevronClassName} />
  ) : (
    trailing
  );
  // Раньше `rest`: потребитель вправе переписать атрибуты сам.
  const aria = { 'aria-haspopup': view.ariaHaspopup, 'aria-expanded': view.ariaExpanded };

  if (presentation === 'sheet') {
    return (
      <ActionSheetItem
        {...aria}
        {...rest}
        focusableWhenDisabled
        tone={tone}
        icon={icon}
        trailing={slot}
        hint={hint}
      >
        {children}
      </ActionSheetItem>
    );
  }

  return (
    <PopupItem
      {...aria}
      {...rest}
      focusableWhenDisabled
      tone={tone}
      icon={icon}
      dot={dot}
      counter={counter}
      keyLabel={keyLabel}
      trailing={slot}
      hint={hint}
    >
      {children}
    </PopupItem>
  );
};

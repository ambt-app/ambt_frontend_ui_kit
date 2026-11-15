import { type FC, useContext, useId } from 'react';
import { resolveMenuGroupView } from '../../core';
import { MenuPresentationContext } from './lib/MenuPresentationContext';
import type { MenuGroupProps } from './model/types';

/**
 * Группа пунктов выбора с подписью (K-53): «Поле» и «Порядок» меню сортировки
 * «Задач». Подпись — не пункт: стрелки её не видят, группа называется ею через
 * `aria-labelledby`. Пункты внутри — `MenuItem` с `checked`: отмечен один.
 * Вид подписи — по виду меню: панель или лист.
 */
export const MenuGroup: FC<MenuGroupProps> = ({ label, className, children, ...rest }) => {
  const presentation = useContext(MenuPresentationContext);
  const labelId = useId();
  const view = resolveMenuGroupView({ presentation, className });

  return (
    // biome-ignore lint/a11y/useSemanticElements: группа пунктов внутри `role="menu"` — `fieldset` там не место (WAI-ARIA APG, menu с group)
    <div {...rest} className={view.className} role="group" aria-labelledby={labelId}>
      <span id={labelId} className={view.labelClassName}>
        {label}
      </span>
      {children}
    </div>
  );
};

import type { HTMLAttributes } from 'react';
import type { TabsDot, TabsItem, TabsVariant } from '../../../core';

export type { TabsDot, TabsItem, TabsVariant };

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'role'> {
  items: readonly TabsItem[];
  /** Идентификатор выбранного пункта. Компонент состояния не держит. */
  activeId: string;
  onChange: (id: string) => void;
  /** По умолчанию `underline`. */
  variant?: TabsVariant;
  /**
   * Доступное имя ряда. Проп, а не словарь: кит без i18n — так же устроены
   * `closeLabel` у модалки и подписи ручки листа.
   *
   * Обязателен: `role="tablist"` без подписи для скринридера бесполезен — он
   * объявляет группу вкладок, не говоря, вкладок чего.
   */
  label: string;
  /**
   * Идентификатор панели, которой правит ряд. Без него `role="tab"` объявляет
   * вкладки, но не говорит, чем они управляют, — для скринридера это хуже
   * обычных кнопок.
   */
  panelId?: string;
  /**
   * Префикс идентификаторов пунктов. По умолчанию генерируется. Передавайте
   * свой, когда панели нужен `aria-labelledby`: тогда потребитель собирает то же
   * значение помощником `tabsItemElementId`.
   */
  idPrefix?: string;
  /** Ряд прокручивается по горизонтали — лента колонок канбана на мобиле. */
  scrollable?: boolean;
}

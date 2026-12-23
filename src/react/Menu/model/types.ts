import type { HTMLAttributes, ReactNode } from 'react';
import type {
  MenuAlign,
  MenuAnchor,
  MenuCloseReason,
  CheckRole as MenuItemCheckRole,
  MenuItemTone,
  MenuPoint,
  MenuPresentation,
  MenuVariant,
} from '../../../core';
import type { PopupItemProps } from '../../Popup';

export type {
  MenuAlign,
  MenuAnchor,
  MenuCloseReason,
  MenuItemCheckRole,
  MenuItemTone,
  MenuPoint,
  MenuPresentation,
  MenuVariant,
};

/**
 * Атрибуты (`id`, `data-*`, `className`) ложатся на поверхность меню: панель или
 * лист. Роль, подпись, стиль и обработчики щелчка и `contextmenu` компонент
 * ставит сам — одноимённые пропы молча терялись бы, поэтому их нет в типе, как
 * у `PopoverProps`.
 */
export interface MenuProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    | 'role'
    | 'title'
    | 'style'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'onClick'
    | 'onContextMenu'
  > {
  /** Намерение потребителя. Без источника позиции меню не показывается. */
  open: boolean;
  /**
   * Откуда встать: элемент-якорь (`event.currentTarget` кнопки «⋯») или точка
   * курсора (`useContextMenuPoint`). У якоря меню клавиатурное, у точки
   * клавиатуры нет вовсе.
   */
  anchor: MenuAnchor | null;
  /**
   * Имя меню для скринридера, пока заголовок не нарисован. Нарисованный
   * заголовок называет меню сам, так что в подменю имя меняется вместе с
   * `title`. У облика `toolbar` панель заголовка не рисует (`title`) и всегда
   * называется `label` — в подменю тоже, поэтому там меняйте и его; лист
   * заголовок рисует и называется им. Кит без i18n, поэтому проп.
   */
  label: string;
  /**
   * Заголовок в шапке: «KEY · название», «Доска «имя»», в подменю — его имя
   * (прототип :2349, :2381, :2353). У листа — заголовок `ActionSheet`. У облика
   * `toolbar` в панели не рисуется — только в листе (:1381).
   */
  title?: ReactNode;
  /**
   * Возврат из подменю. Передан — в шапке стоит «‹» (у листа — пункт «Назад»).
   * Подменю — это смена `children` и `title` у того же меню: роль сама
   * перемеряет высоту.
   */
  onBack?: () => void;
  /** Подпись возврата: `aria-label` у «‹», текст пункта у листа. */
  backLabel?: string;
  /** Пояснение под пунктами после разделителя (прототип :812, :2362). */
  note?: ReactNode;
  /**
   * Содержимое листа между заголовком и списком пунктов, вне `role="menu"`
   * (AMBT-402; NF-27.8): органы, которым в меню не место, — чипы-тумблеры,
   * подписанные `MenuGroup`. Табом до них доходят, стрелки ходят только по
   * пунктам, нажатие меню не закрывает, фокус открытия — на первом пункте. Кнопке
   * `size="compact"` в слоте кит добирает цель 44. В панели не рисуется; в подменю
   * не передавайте.
   */
  sheetHeader?: ReactNode;
  /** Панель, лист снизу или по ширине окна (по умолчанию). */
  presentation?: MenuPresentation;
  /**
   * Облик панели. `context` (по умолчанию) — меню объекта у «⋯» и в точке:
   * 236, --sfDD, заголовок в шапке (прототип :801). `toolbar` — меню кнопки в
   * шапке экрана, «Ещё ▾» и фильтр исполнителя: 210 содержимого (224 снаружи),
   * --surface, зазор 6, без заголовка в панели (:450, :440). `toolbar-wide` — тот же облик с панелью 260 снаружи (`box-sizing:border-box`, кадр CH-10.5.3) и фоном --sfDD с размытием, как в кадре: для пункта с подсказкой клавиши, который не помещается в 224. Лист снизу у
   * обликов общий.
   */
  variant?: MenuVariant;
  /**
   * Край якоря, на котором стоит панель: `end` (по умолчанию) — правый край панели по правому краю
   * якоря, `start` — левый по левому (AMBT-686: «⋯» шапки списка чата растёт вправо от края списка,
   * а не уходит влево на рейл хоста). Меню от точки курсора всегда `start`; лист не выравнивается.
   */
  align?: MenuAlign;
  /**
   * Блок, по левому и правому краю которого ставится панель вместо краёв якоря (`align` отсчитывается
   * от него). Нужен, когда кнопка стоит в углу шапки, а меню по кадру выровнено по шапке: «⋯» шапки
   * списка чата (CH-10.5.3). Якорь остаётся источником верха и зазора, «внутри» (нажатие на него
   * меню не закрывает) и возврата фокуса. От точки курсора и в листе не действует.
   */
  alignTo?: HTMLElement | null;
  /** Подпись затемнения листа: оно — кнопка «закрыть». */
  closeLabel?: string;
  /**
   * Подписи ручки листа (L3-24g). Ручка — кнопка: нажатие раскрывает свёрнутый
   * лист до потолка и сворачивает раскрытый, `aria-expanded` говорит, в каком он
   * положении. Подпись — то, что сделает нажатие: `expandLabel` у свёрнутого,
   * `collapseLabel` у раскрытого. В панели ручки нет. Умолчания кита английские —
   * передавайте подписи из своего i18n.
   *
   * По умолчанию: `Expand` и `Collapse`.
   */
  expandLabel?: string;
  /** Подпись ручки раскрытого листа — см. `expandLabel`. По умолчанию: `Collapse`. */
  collapseLabel?: string;
  /**
   * Просьба закрыться: `outside`, `escape`, `scroll`, `select`. Закрывает
   * потребитель, переводя `open` в `false`.
   */
  onClose: (reason: MenuCloseReason) => void;
  /** Пункты: `MenuItem` и `Separator`. */
  children?: ReactNode;
}

/**
 * `focusableWhenDisabled` у пункта меню не задаётся: погашенный пункт меню всегда
 * остаётся в фокусе (решение владельца 14.09). `selected` у пункта меню нет:
 * отметка выбора меню — `MenuItem.checked` с `menuitemradio` (этап А) или
 * `menuitemcheckbox` (`checkRole="checkbox"`, мультивыбор), а точка
 * без роли скринридеру выбранное не скажет.
 */
export interface MenuItemProps
  extends Omit<PopupItemProps, 'tone' | 'focusableWhenDisabled' | 'selected'> {
  /** Тон подписи. `muted` у пункта меню нет: в листе его не нарисовать. */
  tone?: MenuItemTone;
  /**
   * Пункт открывает подменю: стрелка «›» справа, `aria-haspopup="menu"` и
   * `aria-expanded="false"`, и выбор такого пункта меню не закрывает.
   */
  submenu?: boolean;
}

/**
 * Группа пунктов выбора с подписью (K-53). Роль и `aria-labelledby` компонент
 * ставит сам, поэтому их нет в типе.
 */
export interface MenuGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label' | 'aria-labelledby'> {
  /** Подпись группы: «Поле», «Порядок». Она же имя группы. */
  label: ReactNode;
  /** Пункты группы — `MenuItem` с `checked` (и `checkRole`, если флажки). */
  children?: ReactNode;
}

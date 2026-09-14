/**
 * Точка в координатах вьюпорта (`clientX` / `clientY`): курсор, у которого
 * открыли контекстное меню.
 */
export interface MenuPoint {
  x: number;
  y: number;
}

/**
 * Откуда меню берёт позицию: элемент-якорь (кнопка «⋯») или точка курсора.
 *
 * От этого зависит не только геометрия. Меню у якоря — клавиатурное: фокус
 * уходит на первый пункт, стрелки ходят по пунктам, Esc возвращает фокус на
 * якорь. Меню в точке клавиатуры не имеет вовсе (решение владельца 14.09): это
 * короткий путь мышью к тому же меню, а клавиатурный путь остаётся у «⋯».
 */
export type MenuAnchor = HTMLElement | MenuPoint;

/**
 * Почему меню просит закрыться.
 *
 * - `outside` — нажатие мимо панели (у листа — по затемнению);
 * - `escape` — Esc;
 * - `scroll` — прокрутка страницы: панель стоит в координатах окна и за
 *   карточкой не поедет (прототип :1924). Листа это не касается — он у нижнего
 *   края и от карточки не зависит;
 * - `select` — выбран пункт.
 *
 * Изменения размера окна в списке нет: на нём позиция пересчитывается, а не
 * закрывается (конвенция кита — `Popover`, `Select`). Кит решения не принимает,
 * только сообщает: закрывает потребитель, переводя `open` в `false`.
 */
export type MenuCloseReason = 'outside' | 'escape' | 'scroll' | 'select';

/**
 * Как рисовать меню.
 *
 * - `auto` — по ширине окна: панель от 768, лист снизу уже (граница кита,
 *   `layout.scss`; прототип :1911, :2395–2396). При переходе через границу
 *   открытое меню не закрывается, а меняет вид — как в прототипе;
 * - `panel` / `sheet` — вид задан потребителем: витрина, тест или экран,
 *   который сам решает раскладку (узкая боковая колонка на широком окне).
 */
export type MenuPresentation = 'auto' | 'panel' | 'sheet';

/** Вид, в котором меню нарисовано сейчас. */
export type MenuResolvedPresentation = 'panel' | 'sheet';

/**
 * Тон пункта меню. Без `muted` у `PopupItem`: пункт меню рисуется и в листе,
 * а у `ActionSheetItem` такого тона нет.
 */
export type MenuItemTone = 'normal' | 'danger';

/** Всё, что нужно ядру для расчёта вида меню, без типов конкретного фреймворка. */
export interface MenuViewInput {
  presentation: MenuResolvedPresentation;
  hasTitle?: boolean;
  hasBack?: boolean;
  hasNote?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface MenuView {
  /** Классы панели: поверхность `Popover` плюс свои. */
  panelClassName: string;
  headerClassName: string;
  backClassName: string;
  titleClassName: string;
  noteClassName: string;
  sheetLayerClassName: string;
  sheetBackdropClassName: string;
  sheetClassName: string;
  sheetBackIconClassName: string;
  sheetNoteClassName: string;
  /** Шапка панели: есть заголовок или возврат из подменю. */
  showHeader: boolean;
  showTitle: boolean;
  showBack: boolean;
  showNote: boolean;
  isSheet: boolean;
}

export interface MenuItemViewInput {
  /** Пункт открывает подменю: стрелка справа и `aria-haspopup`. */
  submenu?: boolean;
  /** Потребитель передал свой правый слот — стрелка по умолчанию не нужна. */
  hasTrailing?: boolean;
}

export interface MenuItemView {
  showChevron: boolean;
  chevronClassName: string;
  /** `aria-haspopup` пункта; `undefined` — атрибута нет. */
  ariaHaspopup: 'menu' | undefined;
  /** `aria-expanded` пункта; `undefined` — атрибута нет. */
  ariaExpanded: false | undefined;
}

/** Событие `contextmenu` в объёме, который читает правило открытия. */
export interface ContextMenuEventLike {
  clientX: number;
  clientY: number;
  defaultPrevented: boolean;
  /** Есть у `PointerEvent`; у `MouseEvent` старых движков его нет. */
  pointerType?: unknown;
}

/**
 * Каким вводом пользователь пришёл последним: тип указателя последнего
 * `pointerdown` или `keyboard` — клавиша, открывающая контекстное меню.
 */
export type ContextMenuInput = 'mouse' | 'pen' | 'touch' | 'keyboard' | (string & {});

/** Следит за последним вводом в документе, пока его держит хоть один потребитель. */
export interface ContextMenuInputTracker {
  read: () => ContextMenuInput | null;
  release: () => void;
}

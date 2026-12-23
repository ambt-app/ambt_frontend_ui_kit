import type { SheetDetent } from '../../Modal/sheet';
import type { SheetPresentation, SheetResolvedPresentation } from '../../shared/sheet';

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
export type MenuPresentation = SheetPresentation;

/** Вид, в котором меню нарисовано сейчас. */
export type MenuResolvedPresentation = SheetResolvedPresentation;

/**
 * Облик панели — по роли меню в интерфейсе (ADR-032, решение 2).
 *
 * - `context` — меню объекта: карточки задачи или доски, у «⋯» и в точке
 *   правого клика (прототип :801). Ширина 236, поверхность --sfDD с появлением
 *   omFade, шапка с заголовком объекта («KEY · название») — без неё у меню в
 *   точке не видно, чьё оно;
 * - `toolbar` — меню кнопки в ряду действий экрана: «Ещё ▾» в шапке доски
 *   (:450) и фильтр исполнителя рядом с ней (:440). Ширина 210 содержимого (снаружи
 *   224 при --bw 1px), поверхность --surface без появления, заголовка в панели нет — чьё меню, говорит кнопка
 *   под ним. Заголовок остаётся листу на узком экране (:1381): там кнопки не
 *   видно.
 *
 * - `toolbar-wide` — тот же облик `toolbar` с широкой панелью: ширина 260 снаружи
 *   (`box-sizing:border-box`, как 236 у `context`), а не 210 содержимого. Для меню, где
 *   пункт с подсказкой клавиши не помещается в 224: «Отметить всё прочитанным ⇧Esc»
 *   в «⋯» шапки списка чата (кадр CH-10.5.3). Поверхность, зазор 6 и отсутствие
 *   заголовка в панели те же, что у `toolbar`; ширина внешняя при любой стилистике
 *   (рамка и поля её не раздувают), и план знает её до отрисовки.
 *
 * Лист снизу, пункты, клавиатура и закрытие у обликов общие.
 */
export type MenuVariant = 'context' | 'toolbar' | 'toolbar-wide';

/**
 * Какой край панели меню от якоря стоит на каком краю якоря (AMBT-686).
 *
 * - `end` (по умолчанию) — правый край панели по правому краю якоря: «⋯» и «Ещё ▾» в правой
 *   части экрана (прототип :2207–2208, :450);
 * - `start` — левый край панели по левому краю якоря: меню, которое по кадру растёт вправо от
 *   своего места (CH-10.5.3: «⋯» шапки списка чата стоит у левого края списка, а не уходит
 *   влево на рейл хоста).
 *
 * Меню от точки курсора всегда `start`; лист снизу выравнивания не имеет.
 */
export type MenuAlign = 'start' | 'end';

/**
 * Тон пункта меню. Без `muted` у `PopupItem`: пункт меню рисуется и в листе,
 * а у `ActionSheetItem` такого тона нет.
 */
export type MenuItemTone = 'normal' | 'danger';

/** Всё, что нужно ядру для расчёта вида меню, без типов конкретного фреймворка. */
export interface MenuViewInput {
  presentation: MenuResolvedPresentation;
  /** Облик панели, по умолчанию `context`. */
  variant?: MenuVariant;
  hasTitle?: boolean;
  hasBack?: boolean;
  hasNote?: boolean;
  className?: string;
  /**
   * Положение листа (L3-24g): класс поверхности. Держит адаптер, двигает ядро
   * (`controlSheet`). В панели не действует. По умолчанию — свёрнут.
   */
  detent?: SheetDetent;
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
  /** Лист — оформление `ActionSheet`: фон, рамка, радиусы, въезд. */
  sheetRootClassName: string;
  /** Заголовок листа над списком; он же имя меню (`aria-labelledby`). */
  sheetTitleClassName: string;
  /** Слот `sheetHeader` листа: над списком и вне его роли. */
  sheetHeaderClassName: string;
  /** Список пунктов листа с `role="menu"`: прокручивается он, а не лист. */
  sheetListClassName: string;
  sheetBackIconClassName: string;
  sheetNoteClassName: string;
  /** Шапка панели: заголовок или возврат из подменю. */
  showHeader: boolean;
  /**
   * Заголовок нарисован: в листе — всегда, когда он есть; в панели — только у
   * облика `context`. Нарисованный заголовок и называет меню.
   */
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

/** Всё, что нужно ядру для расчёта вида группы пунктов (K-53). */
export interface MenuGroupViewInput {
  presentation: MenuResolvedPresentation;
  className?: string;
}

/** Готовая модель группы: обёртка с ролью и подпись над пунктами. */
export interface MenuGroupView {
  className: string;
  labelClassName: string;
  role: 'group';
}

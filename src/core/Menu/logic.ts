import { actionSheetClassNames } from '../ActionSheet/classNames';
import { popoverClassNames } from '../Popover/classNames';
import { planPopoverPosition } from '../Popover/logic';
import type {
  PopoverAnchor,
  PopoverPanelStyle,
  PopoverPlan,
  PopoverViewport,
} from '../Popover/model/types';
import { resolveSelectDropdownTarget } from '../Select/utils/selectDropdownLayer';
import { resolveSheetPresentation, SHEET_MEDIA_QUERY, sheetClassNames } from '../shared/sheet';
import { resolveSheetDetentClassName } from '../shared/sheetSwipe';
import { MENU_BACK_ATTRIBUTE, menuClassNames } from './classNames';
import type {
  ContextMenuEventLike,
  ContextMenuInput,
  MenuAlign,
  MenuAnchor,
  MenuGroupView,
  MenuGroupViewInput,
  MenuItemView,
  MenuItemViewInput,
  MenuPoint,
  MenuPresentation,
  MenuResolvedPresentation,
  MenuVariant,
  MenuView,
  MenuViewInput,
} from './model/types';

/** Ширина панели — 236 (прототип :801, `width:236px`; :2206 и :2215, `W = 236`). */
export const MENU_WIDTH = 236;

/** Зазор между якорем и панелью — 4 (прототип :2208, `r.bottom + 4`). */
export const MENU_ANCHOR_GAP = 4;

/**
 * Ширина СОДЕРЖИМОГО панели облика `toolbar` — 210 (прототип :450, «Ещё ▾»,
 * `min-width:210px`).
 *
 * У :450 `box-sizing` не задан, а общего сброса у прототипа нет (`<style>`
 * :17–39, `support.js`): 210 — ширина содержимого, и поля 6 + 6 и рамка --bw
 * ложатся снаружи. Снаружи панель 224, у Бетона (--bw 2px) 226. У контекстной
 * панели наоборот — `box-sizing:border-box;width:236px` (:801), и 236 уже
 * внешняя. Поэтому план прибавляет к 210 поля и рамку, прочитанные у самой панели
 * (`panelInset`, замер `measureMenu`), — и ширина совпадает с прототипом при
 * любой стилистике.
 *
 * Отступление (ADR-032, решение 3): у прототипа это нижняя граница, и панель
 * росла бы по длинной подписи, а у роли ширина точная, как 236 у `context`.
 * План прижимает панель к краю окна и должен знать ширину до отрисовки;
 * длинная подпись пункта уходит в многоточие (`PopupItem`, так же у :809). Пункты
 * «Ещё ▾» (:451–455) в 210 помещаются. Фильтр исполнителя в прототипе держит
 * `min-width:200px` (:440), снаружи 214 — облик один на обе кнопки, и фильтр на
 * 10px шире.
 */
export const MENU_TOOLBAR_WIDTH = 210;

/**
 * Внешняя ширина панели облика `toolbar-wide` — 260 (кадр CH-10.5.3 «⋯» шапки списка
 * чата: `box-sizing:border-box;width:260px`). В отличие от `toolbar`, ширина внешняя,
 * как 236 у `context`: поля и рамка в неё входят и `panelInset` не читается — ширина
 * совпадает с кадром при любой стилистике.
 */
export const MENU_TOOLBAR_WIDE_WIDTH = 260;

/** Облики с общим «тулбарным» оформлением: поверхность --surface, зазор 6, без заголовка в панели. */
const isToolbarFamily = (variant: MenuVariant): boolean =>
  variant === 'toolbar' || variant === 'toolbar-wide';

/**
 * Зазор между кнопкой и панелью облика `toolbar` — 6 (прототип :450 и :440,
 * `top:calc(100% + 6px)`).
 */
export const MENU_TOOLBAR_ANCHOR_GAP = 6;

/** Зазор от точки курсора — 0: верх панели ровно в `clientY` (прототип :2217). */
export const MENU_POINT_GAP = 0;

/** Отступ панели от края окна — 8 (прототип :2207 и :2216, `Math.max(8, …)`). */
export const MENU_VIEWPORT_MARGIN = 8;

/**
 * Граница листа снизу — общая для выпадающих ролей кита (`SHEET_MEDIA_QUERY`,
 * ADR-058). Имя меню остаётся ради потребителей ядра, писавших его до того, как
 * лист стал правилом всех ролей.
 */
export const MENU_SHEET_MEDIA_QUERY = SHEET_MEDIA_QUERY;

/** Точка ли источник позиции. Проверка по форме, а не `instanceof`: элемент из iframe — тоже элемент. */
export const isMenuPoint = (anchor: MenuAnchor): anchor is MenuPoint =>
  typeof (anchor as HTMLElement).getBoundingClientRect !== 'function';

/** Вид меню по оси `presentation` — то же правило, что у `Select` и `Popover`. */
export const resolveMenuPresentation: (
  presentation: MenuPresentation,
  matchesSheetQuery: boolean,
) => MenuResolvedPresentation = resolveSheetPresentation;

/**
 * Внешняя ширина панели и зазор от якоря облика (у точки зазор 0 при любом
 * облике).
 *
 * `panelInset` — поля и рамка панели по горизонтали. Нужны только облику
 * `toolbar`: его 210 — ширина содержимого (`MENU_TOOLBAR_WIDTH`), а 236 у
 * `context` и 260 у `toolbar-wide` — уже внешние.
 */
export const resolveMenuGeometry = (
  variant: MenuVariant = 'context',
  panelInset = 0,
): { width: number; anchorGap: number } => {
  if (variant === 'toolbar-wide') {
    return { width: MENU_TOOLBAR_WIDE_WIDTH, anchorGap: MENU_TOOLBAR_ANCHOR_GAP };
  }
  return variant === 'toolbar'
    ? { width: MENU_TOOLBAR_WIDTH + panelInset, anchorGap: MENU_TOOLBAR_ANCHOR_GAP }
    : { width: MENU_WIDTH, anchorGap: MENU_ANCHOR_GAP };
};

export const resolveMenuView = ({
  presentation,
  variant = 'context',
  hasTitle = false,
  hasBack = false,
  hasNote = false,
  className,
  detent = 'collapsed',
}: MenuViewInput): MenuView => {
  const isSheet = presentation === 'sheet';
  // Облик `toolbar` заголовка в панели не рисует: чьё меню, говорит кнопка под
  // ним. Лист заголовок рисует всегда — кнопки там не видно (прототип :1381).
  const showTitle = hasTitle && (isSheet || variant === 'context');
  return {
    // Поверхность — панель `Popover` (--sfDD, рамка, радиус, тень, размытие,
    // omFade .12s — прототип :801 и :1146 из одного семейства), своё у меню —
    // отступ, слой и сброс умолчаний `[popover]` (styles.scss). Облик `toolbar`
    // перекрашивает её модификатором.
    panelClassName: [
      popoverClassNames.panel,
      menuClassNames.panel,
      isToolbarFamily(variant) ? menuClassNames.panelToolbar : undefined,
      variant === 'toolbar-wide' ? menuClassNames.panelToolbarWide : undefined,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    headerClassName: menuClassNames.header,
    backClassName: menuClassNames.back,
    titleClassName: menuClassNames.title,
    noteClassName: menuClassNames.note,
    // Слой, затемнение и поверхность — общие у ролей (ADR-058); класс меню
    // остаётся на каждом узле: по нему адресуют лист меню и стили, и тесты.
    sheetLayerClassName: `${sheetClassNames.layer} ${menuClassNames.sheetLayer}`,
    sheetBackdropClassName: `${sheetClassNames.backdrop} ${menuClassNames.sheetBackdrop}`,
    sheetClassName: [
      sheetClassNames.surface,
      menuClassNames.sheet,
      resolveSheetDetentClassName(detent),
    ].join(' '),
    sheetRootClassName: actionSheetClassNames.root,
    sheetTitleClassName: actionSheetClassNames.title,
    sheetHeaderClassName: menuClassNames.sheetHeader,
    // Класс потребителя — на узел с ролью, как у панели: её роль и атрибуты
    // потребителя тоже на одном узле.
    sheetListClassName: [actionSheetClassNames.content, menuClassNames.sheetList, className]
      .filter(Boolean)
      .join(' '),
    sheetBackIconClassName: menuClassNames.sheetBackIcon,
    sheetNoteClassName: menuClassNames.sheetNote,
    // У листа шапку рисует `ActionSheet` (заголовок), а возврат — пункт листа.
    // У облика `toolbar` шапка панели — только ради «‹» подменю: без неё мышью из
    // подменю не вернуться.
    showHeader: !isSheet && (showTitle || hasBack),
    showTitle,
    showBack: hasBack,
    showNote: hasNote,
    isSheet,
  };
};

export const resolveMenuItemView = ({
  submenu = false,
  hasTrailing = false,
}: MenuItemViewInput): MenuItemView => ({
  showChevron: submenu && !hasTrailing,
  chevronClassName: menuClassNames.chevron,
  ariaHaspopup: submenu ? 'menu' : undefined,
  // Подменю подменяет содержимое той же панели (прототип :2368–2369): пока оно
  // открыто, пункта-родителя на экране нет, и видимый пункт всегда свёрнут.
  ariaExpanded: submenu ? false : undefined,
});

/**
 * Группа пунктов выбора с подписью (K-53): меню сортировки «Задач» — «Поле» и
 * «Порядок». Подпись — не пункт: стрелки её не видят, а группа называется ею
 * через `aria-labelledby`. В панели подпись — моно 10.5 капс .08em, как
 * заголовок меню; в листе — `--fl` .1em, как заголовок листа.
 */
export const resolveMenuGroupView = ({
  presentation,
  className,
}: MenuGroupViewInput): MenuGroupView => ({
  className: [menuClassNames.group, className].filter(Boolean).join(' '),
  labelClassName: [
    menuClassNames.groupLabel,
    presentation === 'sheet' ? menuClassNames.groupLabelSheet : null,
  ]
    .filter(Boolean)
    .join(' '),
  role: 'group',
});

/** Последний прямоугольник источника, прочитанный, пока тот был в документе. */
export interface MenuAnchorRectMemory {
  source: MenuAnchor;
  rect: PopoverAnchor;
}

/**
 * Прямоугольник источника: у точки — нулевого размера.
 *
 * Якорь, снятый с документа, отдаёт нули, и план поставил бы панель в угол окна
 * (8, 4). Открытое меню переживает такое без закрытия: на 768 оно по решению не
 * закрывается, а меняет вид (прототип :2395–2396), а трекер на той же ширине
 * меняет дерево канбана целиком (`KanbanBoard` ↔ `KanbanBoardMobile`) — старая
 * «⋯» уходит из документа; карточку перемонтирует и дозагрузка доски. Тогда
 * берётся последний прямоугольник того же якоря из `memory` — так прототип
 * держит `l` и `t`, посчитанные при открытии (:2207–2208), что бы ни стало с
 * кнопкой.
 */
export const readMenuAnchorRect = (
  anchor: MenuAnchor,
  memory: MenuAnchorRectMemory | null = null,
  alignTo: HTMLElement | null = null,
): PopoverAnchor => {
  if (isMenuPoint(anchor)) {
    return { top: anchor.y, bottom: anchor.y, left: anchor.x, right: anchor.x };
  }
  if (!anchor.isConnected && memory !== null && memory.source === anchor) {
    return memory.rect;
  }
  const rect = anchor.getBoundingClientRect();
  // `alignTo` (AMBT-686) — край не у кнопки, а у содержащего её блока: верх, низ и зазор остаются
  // от якоря, левый и правый край берутся у блока. Снятый с документа блок не мерится (нули).
  const edges = alignTo?.isConnected ? alignTo.getBoundingClientRect() : rect;
  return { top: rect.top, bottom: rect.bottom, left: edges.left, right: edges.right };
};

/** Запомнить прямоугольник источника — снятый с документа якорь оставляет прежний. */
export const rememberMenuAnchorRect = (
  anchor: MenuAnchor,
  memory: MenuAnchorRectMemory | null,
  alignTo: HTMLElement | null = null,
): MenuAnchorRectMemory => ({ source: anchor, rect: readMenuAnchorRect(anchor, memory, alignTo) });

/** Совпадают ли источники: элемент — тот же узел, точка — те же координаты. */
export const isSameMenuAnchor = (a: MenuAnchor, b: MenuAnchor): boolean => {
  if (isMenuPoint(a) || isMenuPoint(b)) {
    return isMenuPoint(a) && isMenuPoint(b) && a.x === b.x && a.y === b.y;
  }
  return a === b;
};

export interface MenuPlanInput {
  /** Прямоугольник источника (`readMenuAnchorRect`). */
  rect: PopoverAnchor;
  /** Источник — точка курсора, а не якорь. */
  fromPoint: boolean;
  /** Облик: ширина и зазор от якоря (`resolveMenuGeometry`). По умолчанию `context`. */
  variant?: MenuVariant;
  /** Край якоря, на котором стоит панель (`MenuAlign`). От точки не действует. По умолчанию `end`. */
  align?: MenuAlign;
  /**
   * Поля и рамка панели по горизонтали, ЗАМЕРЕННЫЕ (`measureMenu`). Облик
   * `toolbar` прибавляет их к ширине содержимого 210; `context` их не читает.
   * По умолчанию 0.
   */
  panelInset?: number;
  viewport: PopoverViewport;
  /** ЗАМЕРЕННАЯ полная высота панели по границе рамки. */
  contentHeight: number;
  /**
   * Сторона и верх, выбранные первым планом этого открытия. Передан — план
   * сторону заново не выбирает (`pinMenuPlan`).
   */
  pin?: MenuPlanPin | null;
}

/**
 * Сторона и верхний край панели, выбранные при открытии от источника.
 *
 * Прототип считает `l` и `t` один раз, в `openCm` / `openCtx` (:2207–2208,
 * :2216–2217), а подменю меняет только содержимое: `cm: {...s.cm, sub}`
 * (:2368–2369). Шапка с «‹» остаётся под курсором, куда бы ни выросла панель.
 * Перемер после подмены (решение владельца: высота замеряется, ADR-032 р.3)
 * этого не отменяет: новая высота уточняет прижим к краю окна, но сторону не
 * перевыбирает. Иначе меню, раскрытое вверх, от подменю покороче перепрыгивало
 * бы под курсор, а «‹» уезжала бы на сотни пикселей.
 */
export interface MenuPlanPin {
  /** Источник, для которого выбраны сторона и верх. Другой источник — новый план. */
  source: MenuAnchor;
  placement: PopoverPlan['placement'];
  /** Верх панели от верхней кромки источника: `top − rect.top`. */
  offset: number;
}

export const pinMenuPlan = (
  source: MenuAnchor,
  rect: PopoverAnchor,
  plan: PopoverPlan,
): MenuPlanPin => ({ source, placement: plan.placement, offset: plan.top - rect.top });

/**
 * Координаты панели меню — план `Popover` с числами и правилами меню.
 *
 * - от якоря: правый край панели по правому краю якоря, зазор 4 (прототип
 *   :2207–2208); у облика `toolbar` — зазор 6 и ширина 210 плюс `panelInset`
 *   (:450, `right:0`); с `align: 'start'` — левый край по левому краю якоря;
 * - от точки: левый край в `x`, верх в `y`, зазор 0 (:2216–2217).
 *
 * В обоих случаях отступ от окна 8 и переворот «вверх, как только не влезает
 * вниз» (`flip: 'overflow'`). У «Ещё ▾» прототипа (:450) панель `absolute`, не
 * прижимается к окну и не переворачивается; роль держит одно правило на оба
 * облика (ADR-032, решение 3): кнопка в шапке экрана стоит у верхнего края, и
 * переворот там не срабатывает, а прижим к краю окна спасает панель от обрезки.
 *
 * С `pin` — перемер того же открытия (подменю, пояснение, дозагрузка пунктов):
 * сторона и верх берутся из `pin`, как `l` и `t` прототипа (:2368–2369). Если
 * новая высота до нижнего отступа не достаёт, панель сдвигается вверх ровно на
 * выход за него, а не переворачивается; выше окна — ужимается до окна без двух
 * отступов, остальное в прокрутку. У прототипа низ в этом случае уходил за край
 * — отступление по ADR-032 р.3, то же, что у первого плана.
 */
export const planMenuPosition = ({
  rect,
  fromPoint,
  variant = 'context',
  align = 'end',
  panelInset = 0,
  viewport,
  contentHeight,
  pin = null,
}: MenuPlanInput): PopoverPlan => {
  const geometry = resolveMenuGeometry(variant, panelInset);
  const plan = planPopoverPosition({
    anchor: rect,
    viewport,
    width: geometry.width,
    contentHeight,
    gap: fromPoint ? MENU_POINT_GAP : geometry.anchorGap,
    margin: MENU_VIEWPORT_MARGIN,
    align: fromPoint ? 'start' : align,
    flip: 'overflow',
  });
  if (pin === null) {
    return plan;
  }
  const height = Math.min(contentHeight, plan.maxHeight);
  const top = Math.max(
    MENU_VIEWPORT_MARGIN,
    Math.min(rect.top + pin.offset, viewport.height - MENU_VIEWPORT_MARGIN - height),
  );
  return { ...plan, top, bottom: viewport.height - top - height, placement: pin.placement };
};

/**
 * Инлайн-стиль панели меню: всегда от верхнего края.
 *
 * `resolvePopoverPanelStyle` раскрытую вверх панель держит за нижний край — у
 * поповера выбора так и надо, он растёт от якоря. У меню неподвижен верх
 * (`top:{{ cmT }}`, прототип :801; `MenuPlanPin`): нижняя кромка съехала бы
 * вместе с шапкой в тот кадр, когда содержимое уже сменилось, а перемер ещё не
 * применён (рост пунктов внутри дочернего компонента).
 */
export const resolveMenuPanelStyle = (plan: PopoverPlan | null): PopoverPanelStyle => {
  if (!plan) {
    return { visibility: 'hidden' };
  }
  return {
    left: `${plan.left}px`,
    top: `${plan.top}px`,
    width: `${plan.width}px`,
    maxHeight: `${plan.maxHeight}px`,
  };
};

/** Совпадают ли два плана: перезамер без изменений не должен рождать рендер. */
export const isSameMenuPlan = (a: PopoverPlan | null, b: PopoverPlan | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.left === b.left &&
    a.top === b.top &&
    a.bottom === b.bottom &&
    a.width === b.width &&
    a.maxHeight === b.maxHeight &&
    a.placement === b.placement);

/**
 * Куда портировать меню: ближайший `<dialog>` от источника, иначе `body` — то же
 * правило, что у `Select` и `Popover` (`resolveSelectDropdownTarget`).
 *
 * У точки элемента нет, и берётся тот, что под ней: правый клик пришёл именно в
 * него. Меню, открытое в модалке, иначе уехало бы в `body` и из модалки не было
 * бы ни видно, ни доступно. Без `elementFromPoint` (jsdom) — `body`.
 */
export const resolveMenuPortalTarget = (anchor: MenuAnchor): HTMLElement => {
  if (!isMenuPoint(anchor)) {
    return resolveSelectDropdownTarget(anchor);
  }
  const hit =
    typeof document.elementFromPoint === 'function'
      ? document.elementFromPoint(anchor.x, anchor.y)
      : null;
  return resolveSelectDropdownTarget(hit as HTMLElement | null);
};

/**
 * Пункты меню: обычные и пункты выбора (`MenuItem.checked`, K-53) — один из
 * группы (`menuitemradio`) и флажки мультивыбора (`menuitemcheckbox`). Стрелки
 * ходят по всем, щелчок по всем выбирает.
 */
const MENU_ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';

/** Пункт принимает фокус: кнопку с нативным `disabled` браузер в фокус не пустит. */
const isFocusableItem = (item: HTMLElement): boolean =>
  !(item as HTMLElement & { disabled?: boolean }).disabled;

/** Пункт можно выбрать: он в фокусе и не погашен ни `disabled`, ни `aria-disabled`. */
const isEnabledItem = (item: HTMLElement): boolean =>
  isFocusableItem(item) && item.getAttribute('aria-disabled') !== 'true';

/**
 * Пункты обхода стрелками в порядке документа.
 *
 * Погашенный пункт в обходе (решение владельца 14.09, WAI-ARIA APG): стрелка
 * встаёт и на него, скринридер читает «недоступно», а выбрать его нельзя —
 * `MenuItem` гасит его `aria-disabled` и глушит щелчок. Так человек с
 * клавиатурой узнаёт, что действие есть, но сейчас закрыто. Меню трекера
 * погашенные пропускало (`Menu.tsx:158`) — это расширение переноса.
 *
 * Пункт с нативным `disabled` в обход не попадает: фокус он не примет, и стрелка
 * на нём застряла бы. Так выглядит `PopupItem` или `ActionSheetItem`, положенный
 * в меню напрямую, без `MenuItem`.
 */
export const listMenuItems = (panel: HTMLElement): HTMLElement[] =>
  Array.from(panel.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR)).filter(isFocusableItem);

/**
 * Куда поставить фокус, когда меню у якоря открылось или сменило содержимое:
 * первый доступный пункт. Возврат «‹» пропускается — в подменю человек пришёл
 * выбирать в нём, а не возвращаться; до «‹» он дойдёт стрелкой вверх. Погашенный
 * пункт первым не берётся — открытие ведёт к действию, а до погашенного
 * дотянется стрелка. Доступных нет вовсе — фокус на первом погашенном: он всё
 * равно уходит в меню, и скринридер прочитает, что пункты недоступны.
 */
export const resolveMenuInitialFocus = (panel: HTMLElement): HTMLElement | null => {
  const items = listMenuItems(panel);
  const enabled = items.filter(isEnabledItem);
  return (
    enabled.find((item) => !item.hasAttribute(MENU_BACK_ATTRIBUTE)) ??
    enabled[0] ??
    items[0] ??
    null
  );
};

/**
 * Куда увести фокус по стрелке. `null` — нажатие не наше.
 *
 * Перенос из меню трекера (`Menu.tsx:153–166`, `:188–191`): ↑↓ по кругу — по
 * всем пунктам, которые принимают фокус, погашенные включительно
 * (`listMenuItems`). Два уточнения:
 * - нажатие берётся, только пока фокус в меню, на якоре или потерян (`body`):
 *   слушатель висит на документе, и стрелки в поле на странице иначе уходили
 *   бы в меню;
 * - без фокуса на пункте ↓ ведёт на первый, ↑ — на последний. У трекера ↑ из
 *   этого положения вёл на предпоследний: остаток от деления на −2.
 */
export const resolveMenuArrowTarget = (
  event: Pick<KeyboardEvent, 'key' | 'defaultPrevented'>,
  panel: HTMLElement,
  anchor: HTMLElement | null,
): HTMLElement | null => {
  if ((event.key !== 'ArrowDown' && event.key !== 'ArrowUp') || event.defaultPrevented) {
    return null;
  }
  const doc = panel.ownerDocument;
  const active = doc.activeElement;
  const ours =
    active === null || active === doc.body || panel.contains(active) || active === anchor;
  if (!ours) {
    return null;
  }
  const items = listMenuItems(panel);
  if (items.length === 0) {
    return null;
  }
  const step = event.key === 'ArrowDown' ? 1 : -1;
  const current = items.indexOf(active as HTMLElement);
  if (current === -1) {
    return step === 1 ? (items[0] ?? null) : (items[items.length - 1] ?? null);
  }
  return items[(current + step + items.length) % items.length] ?? null;
};

/**
 * Потерян ли фокус: браузер, у которого сняли узел с фокусом (пункт ушёл вместе
 * с прежним содержимым), отдаёт его `body` или `<dialog>`, в котором живёт меню.
 */
export const isMenuFocusLost = (panel: HTMLElement): boolean => {
  const doc = panel.ownerDocument;
  const active = doc.activeElement;
  return active === null || active === doc.body || active === resolveSelectDropdownTarget(panel);
};

/**
 * Закрывает ли меню этот щелчок: выбран пункт.
 *
 * Слушатель один на панель, а не на каждый пункт — пункты кладёт потребитель,
 * и роль не знает их заранее. Щелчок доходит до панели ПОСЛЕ обработчика
 * пункта, так что действие успевает выполниться до просьбы закрыться. Не
 * закрывают:
 * - пункт с подменю (`aria-haspopup="menu"` или `"true"` — по ARIA это одно и то
 *   же) — он подменяет содержимое (:2368–2369). Другие значения закрывают:
 *   `dialog` у «Переименовать доску» — это модалка поверх, и меню под ней
 *   оставаться незачем (та же пометка у `FieldButton` кита);
 * - «‹» — возвращает из подменю (:2399);
 * - флажок мультивыбора (`menuitemcheckbox`, `MenuItem checkRole="checkbox"`,
 *   K-53): в фильтре «Приоритет» отмечают несколько значений подряд, и меню,
 *   закрытое после первого, заставляло бы открывать его снова. Закрывают его
 *   Esc, щелчок мимо или потребитель (`open`);
 * - выключенный пункт — браузер щелчок у `disabled` и так не пропустит, а
 *   `aria-disabled` у `MenuItem` пункт гасит без потери фокуса (щелчок глушит
 *   сам пункт, эта проверка — на случай пункта не из кита);
 * - щелчок, обработанный пунктом (`defaultPrevented`): договорённость кита
 *   «preventDefault — я обработал» (1674fde), и пункт вправе оставить меню
 *   открытым.
 */
export const shouldMenuCloseOnClick = (
  event: Pick<MouseEvent, 'defaultPrevented' | 'target'>,
  panel: HTMLElement,
): boolean => {
  if (event.defaultPrevented) {
    return false;
  }
  const target = event.target as Element | null;
  const item = typeof target?.closest === 'function' ? target.closest(MENU_ITEM_SELECTOR) : null;
  if (!(item instanceof HTMLElement) || !panel.contains(item)) {
    return false;
  }
  const haspopup = item.getAttribute('aria-haspopup');
  return (
    isEnabledItem(item) &&
    !item.hasAttribute(MENU_BACK_ATTRIBUTE) &&
    item.getAttribute('role') !== 'menuitemcheckbox' &&
    haspopup !== 'menu' &&
    haspopup !== 'true'
  );
};

/**
 * Каким вводом открыто контекстное меню.
 *
 * Клавиша меню (`keyboard`) побеждает всё: указательное `contextmenu` всегда
 * идёт после `pointerdown`, и тот перезаписал бы последний ввод. Дальше —
 * `pointerType` самого события, если движок его отдаёт (у `contextmenu` как
 * `PointerEvent`), иначе тип последнего `pointerdown`.
 */
export const resolveContextMenuInput = (
  event: Pick<ContextMenuEventLike, 'pointerType'>,
  lastInput: ContextMenuInput | null,
): ContextMenuInput | null => {
  if (lastInput === 'keyboard') {
    return 'keyboard';
  }
  if (typeof event.pointerType === 'string' && event.pointerType !== '') {
    return event.pointerType;
  }
  return lastInput;
};

/**
 * Где открыть контекстное меню по событию `contextmenu`. `null` — не открывать.
 *
 * Правило прототипа (:2211, :2214, :2221): правый клик — дубль «⋯» только для
 * мыши и пера; на таче долгое нажатие отдано перетаскиванию. Не открывают:
 * - касание — и системное меню ему остаётся: без `preventDefault` у ссылки на
 *   карточке доски живёт выноска «открыть в новой вкладке» (разведка В-4,
 *   решение «contextmenu от касания игнорируется»). Прототип отменяет системное
 *   меню до проверки (:2213) — это отступление;
 * - клавиатура (клавиша меню, Shift+F10): у контекстного меню клавиатуры нет
 *   (решение владельца 14.09), клавиатурный путь — кнопка «⋯». Системное меню
 *   браузера при этом остаётся;
 * - событие, уже обработанное вложенным меню (`defaultPrevented`): правый клик
 *   по сообщению внутри списка с собственным меню открывает меню сообщения, а
 *   не оба.
 *
 * Неизвестный ввод открывает меню: у прототипа проверка только на `touch`.
 */
export const resolveContextMenuPoint = (
  event: ContextMenuEventLike,
  lastInput: ContextMenuInput | null,
): MenuPoint | null => {
  if (event.defaultPrevented) {
    return null;
  }
  const input = resolveContextMenuInput(event, lastInput);
  if (input === 'touch' || input === 'keyboard') {
    return null;
  }
  return { x: event.clientX, y: event.clientY };
};

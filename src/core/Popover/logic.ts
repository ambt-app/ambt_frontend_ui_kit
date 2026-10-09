import { actionSheetClassNames } from '../ActionSheet/classNames';
import {
  planSelectDropdownPosition,
  resolveSelectDropdownTarget,
  SELECT_DROPDOWN_GAP,
  SELECT_DROPDOWN_VIEWPORT_MARGIN,
} from '../Select';
import { sheetClassNames } from '../shared/sheet';
import { resolveSheetDetentClassName } from '../shared/sheetSwipe';
import { popoverClassNames } from './classNames';
import type {
  PopoverPanelStyle,
  PopoverPlan,
  PopoverPlanInput,
  PopoverView,
  PopoverViewInput,
} from './model/types';

/** Зазор между якорем и панелью — 6px (прототип :2629, `r.bottom + 6`). */
export const POPOVER_GAP = 6;

/** Отступ панели от края окна — 12px (прототип :2628 и :2630). */
export const POPOVER_VIEWPORT_MARGIN = 12;

export const resolvePopoverView = ({
  className,
  presentation = 'panel',
  detent = 'collapsed',
}: PopoverViewInput): PopoverView => {
  const isSheet = presentation === 'sheet';
  return {
    layerClassName: isSheet
      ? [popoverClassNames.layer, sheetClassNames.layer, popoverClassNames.layerSheet].join(' ')
      : popoverClassNames.layer,
    // У листа поверхность и оформление `ActionSheet` — на самой панели: ручка,
    // заголовок и содержимое встают её прямыми детьми, как в панели встаёт
    // одно содержимое (см. `bodyClassName`).
    panelClassName: [
      ...(isSheet
        ? [
            sheetClassNames.surface,
            sheetClassNames.surfacePinned,
            resolveSheetDetentClassName(detent),
            actionSheetClassNames.root,
            popoverClassNames.sheet,
          ]
        : [popoverClassNames.panel]),
      className,
    ]
      .filter(Boolean)
      .join(' '),
    sheetBackdropClassName: sheetClassNames.backdrop,
    sheetExitClassName: sheetClassNames.exit,
    sheetTitleClassName: actionSheetClassNames.title,
    bodyClassName: isSheet ? sheetClassNames.content : popoverClassNames.body,
    isSheet,
  };
};

/**
 * Ширина панели с поправкой на окно: у края она ужимается, а не вылезает за
 * него. Прототип (:2628) держит ширину неизменной и на окне уже `W + 24` теряет
 * правый отступ; кит оставляет оба отступа по 12 — число то же, из той же строки.
 */
export const fitPopoverWidth = (
  width: number,
  viewportWidth: number,
  margin: number = POPOVER_VIEWPORT_MARGIN,
): number => Math.max(Math.min(width, viewportWidth - margin * 2), 0);

/**
 * Координаты поповера по прямоугольнику якоря.
 *
 * Это обобщение `planSelectDropdownPosition`, а не вторая копия: решение
 * «куда раскрыться» и прижим к краям берутся из плана `Select` как есть. Своих
 * у поповера только три параметра — зазор, отступ от края и ширина (прототип
 * :2627–2630), а у панели списка они другие (5 и 8, ширина по полю): это разные
 * роли, панель селекта :778 и поповер выбора :1146.
 *
 * Параметры переводятся в план `Select` сдвигом системы координат, а не правкой
 * его констант. Окно сжимается на разницу отступов с каждой стороны, якорь
 * сдвигается на неё же и раздувается на разницу зазоров, результат сдвигается
 * обратно. Все формулы плана линейны, поэтому ответ совпадает с тем, что дала бы
 * его копия с нашими числами, — и остаётся верным, если числа `Select` поменяют.
 *
 * Правило переворота — правило `Select`, и это решение, а не недосмотр (поправка
 * 7 к K1). Вниз, пока панель там помещается; не помещается снизу, а сверху места
 * больше — вверх. Высота при этом ЗАМЕРЕННАЯ, а не оценка из :2627 (`H`, артефакт
 * демо). Прототип раскрывается вверх, только если панель влезает туда целиком, и
 * не ужимает её; когда не влезает ни туда, ни туда, его панель уходит за край
 * окна. Кит в этом случае садится на большую сторону и отдаёт панели всё место
 * на ней, а остальное уходит в прокрутку панели: календарь, срезанный краем
 * окна, недоступен вовсе, прокручиваемый — доступен.
 *
 * Меню карточек (`Menu`) берёт этот же план с двумя параметрами, которых у
 * поповера выбора нет: выравнивание по правой кромке якоря (`align: 'end'`,
 * прототип :2207) и переворот по правилу контекстного меню (`flip: 'overflow'`,
 * :2208 и :2217). Точка курсора подаётся прямоугольником нулевого размера. По
 * умолчанию оба параметра дают прежнее поведение — поповер и `Select` их не
 * замечают.
 */
export const planPopoverPosition = ({
  anchor,
  viewport,
  width,
  contentHeight,
  gap = POPOVER_GAP,
  margin = POPOVER_VIEWPORT_MARGIN,
  align = 'start',
  flip = 'larger-side',
}: PopoverPlanInput): PopoverPlan => {
  const panelWidth = fitPopoverWidth(width, viewport.width, margin);
  // Выравнивание по правой кромке — тот же прижим, только от другого желаемого
  // левого края: панель правым краем на правую кромку якоря.
  const desiredLeft = align === 'end' ? (anchor.right ?? anchor.left) - panelWidth : anchor.left;

  if (flip === 'overflow') {
    return planOverflowFlip({
      anchor,
      viewport,
      contentHeight,
      gap,
      margin,
      panelWidth,
      desiredLeft,
    });
  }

  const shiftGap = gap - SELECT_DROPDOWN_GAP;
  const shiftMargin = margin - SELECT_DROPDOWN_VIEWPORT_MARGIN;

  const select = planSelectDropdownPosition({
    anchor: {
      top: anchor.top - shiftGap - shiftMargin,
      bottom: anchor.bottom + shiftGap - shiftMargin,
      left: desiredLeft - shiftMargin,
      width: panelWidth,
    },
    viewport: {
      width: viewport.width - shiftMargin * 2,
      height: viewport.height - shiftMargin * 2,
    },
    contentHeight,
  });

  const { placement } = select;
  const room =
    placement === 'bottom'
      ? viewport.height - anchor.bottom - gap - margin
      : anchor.top - gap - margin;
  const maxHeight = Math.max(room, 0);
  const height = Math.min(contentHeight, maxHeight);
  const top = select.top + shiftMargin;

  return {
    left: select.left + shiftMargin,
    top,
    bottom: viewport.height - top - height,
    width: panelWidth,
    maxHeight,
    placement,
  };
};

/**
 * Переворот по правилу контекстного меню прототипа (`flip: 'overflow'`).
 *
 * Формулы прототипа — :2207–2208 от кнопки «⋯» и :2216–2217 от курсора:
 * - левый край `max(m, min(желаемый, vw − W − m))`;
 * - вниз на `gap` от нижней кромки; не влезает — низ панели на `gap` выше
 *   верхней кромки, но верх не выше `m` от края окна.
 *
 * Два отступления (ADR-032, решение 3):
 * - высота ЗАМЕРЕННАЯ, а не оценка `estH` (300 у задачи и 260 у доски, :2532 и
 *   :2520): оценка на ~50px выше настоящей панели задачи, и перевёрнутое меню
 *   отрывалось от курсора;
 * - проверка «влезает ли вниз» держит отступ `m` и снизу. Прототип сравнивает
 *   с самим краем окна (`> vh`), и панель могла лечь на нижний край вплотную,
 *   тогда как слева, справа и сверху её держат 8. Меню трекера держало отступ со
 *   всех сторон и до переезда — отступление сохраняет его поведение.
 *
 * Третье — то, чего у прототипа нет вовсе: панель выше окна. Прототип садит её
 * на верхний отступ, и низ уходит за край — нижние пункты недоступны. Здесь
 * `maxHeight` — всё окно без двух отступов, и остальное уходит в прокрутку
 * панели (то же решение, что у `larger-side`).
 */
const planOverflowFlip = ({
  anchor,
  viewport,
  contentHeight,
  gap,
  margin,
  panelWidth,
  desiredLeft,
}: {
  anchor: PopoverPlanInput['anchor'];
  viewport: PopoverPlanInput['viewport'];
  contentHeight: number;
  gap: number;
  margin: number;
  panelWidth: number;
  desiredLeft: number;
}): PopoverPlan => {
  const maxHeight = Math.max(viewport.height - margin * 2, 0);
  const height = Math.min(contentHeight, maxHeight);
  const below = anchor.bottom + gap;
  const placement: PopoverPlan['placement'] =
    below + height > viewport.height - margin ? 'top' : 'bottom';
  const top = placement === 'bottom' ? below : Math.max(margin, anchor.top - gap - height);
  const left = Math.max(margin, Math.min(desiredLeft, viewport.width - panelWidth - margin));

  return {
    left,
    top,
    bottom: viewport.height - top - height,
    width: panelWidth,
    maxHeight,
    placement,
  };
};

/**
 * Инлайн-стиль панели по плану.
 *
 * Пока плана нет, панель в документе, но её не видно: без координат она легла
 * бы в левый верхний угол. Её всё равно надо вставить — иначе нечего мерить.
 */
export const resolvePopoverPanelStyle = (plan: PopoverPlan | null): PopoverPanelStyle => {
  if (!plan) {
    return { visibility: 'hidden' };
  }
  const edge =
    plan.placement === 'bottom' ? { top: `${plan.top}px` } : { bottom: `${plan.bottom}px` };
  return {
    left: `${plan.left}px`,
    ...edge,
    width: `${plan.width}px`,
    maxHeight: `${plan.maxHeight}px`,
  };
};

/**
 * Вернуть ли фокус на якорь, когда поповер закрылся.
 *
 * Только если фокус потерялся вместе с панелью: браузер, у которого сняли
 * узел с фокусом, отдаёт его `body` (или `<dialog>`, в который уехал поповер).
 * Сюда же попадает щелчок мимо: нажатие на перехватчик отменено и фокус до
 * конца держится в панели, а уходит он вместе с ней. Если же фокус к закрытию
 * стоит на чём-то живом, его перевёл туда потребитель, и отнимать его обратно
 * нельзя.
 */
export const shouldReturnPopoverFocus = (anchor: HTMLElement): boolean => {
  const active = anchor.ownerDocument.activeElement;
  return (
    active === null ||
    active === anchor.ownerDocument.body ||
    active === resolveSelectDropdownTarget(anchor)
  );
};

/**
 * Узлы, которые платформа сама ставит в порядок табуляции.
 *
 * Список ролевой, а не исчерпывающий: отбор ниже всё равно перепроверяет
 * каждого кандидата по `tabIndex`, поэтому лишнее в селекторе безвредно, а
 * недостающее (`[tabindex]` ловит любой узел, которому табуляцию дали руками)
 * добирается последней строкой.
 */
const TABBABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'audio[controls]',
  'button',
  'details > summary:first-of-type',
  'embed',
  'iframe',
  'input',
  'object',
  'select',
  'textarea',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',');

/**
 * Отрисован ли узел.
 *
 * В браузере это знает платформа: `checkVisibility` учитывает и предков — узел
 * внутри `display: none` не отрисован, хотя собственный computed-стиль у него
 * обычный. В jsdom нет ни раскладки, ни `checkVisibility` (проверено на
 * jsdom 30), поэтому там остаётся собственный computed-стиль: прямой
 * `display: none` / `visibility: hidden` на самом узле он ловит, и правило
 * остаётся проверяемым тестом. `getClientRects` не годится вовсе: в jsdom он
 * пуст у всех узлов, и правило по нему отсекало бы панель целиком.
 */
const isRendered = (element: HTMLElement): boolean => {
  const check = (
    element as HTMLElement & {
      checkVisibility?: (options?: { visibilityProperty?: boolean }) => boolean;
    }
  ).checkVisibility;
  if (typeof check === 'function') {
    // Проверки у `checkVisibility` включаются по одной: без `visibilityProperty`
    // он зовёт видимым и узел с `visibility: hidden`, а тот из порядка табуляции
    // выпадает. `opacity: 0` не спрашиваем намеренно: такой узел браузер табает,
    // и выкидывать его из круга значило бы расходиться с платформой.
    return check.call(element, { visibilityProperty: true });
  }
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return style === undefined || (style.display !== 'none' && style.visibility !== 'hidden');
};

/**
 * Стоит ли узел в порядке табуляции.
 *
 * `tabIndex >= 0` — одна проверка на все случаи отрицательной табуляции:
 * `tabindex="-1"` у дня календаря вне точки табуляции (roving по APG), опция
 * списка `Select`, сама панель. Выключенный орган управления и содержимое
 * `[hidden]` / `[inert]` браузер тоже пропускает.
 *
 * Спрятанное стилями отсеивает `isRendered`: иначе такой узел на краю панели
 * считался бы краем, а фокус на настоящий край не приходил бы никогда — и круг
 * молча отдавал бы Tab платформе, возвращая ровно ту утечку, которую чинит.
 */
const isTabbable = (element: HTMLElement): boolean =>
  element.tabIndex >= 0 &&
  !(element as HTMLElement & { disabled?: boolean }).disabled &&
  element.closest('[hidden],[inert]') === null &&
  isRendered(element);

/** Идёт ли `node` в документе не позже `edge`. */
const isAtOrBefore = (node: HTMLElement, edge: HTMLElement): boolean =>
  node === edge || (node.compareDocumentPosition(edge) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** Идёт ли `node` в документе не раньше `edge`. */
const isAtOrAfter = (node: HTMLElement, edge: HTMLElement): boolean =>
  node === edge || (node.compareDocumentPosition(edge) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;

/**
 * Куда увести фокус, чтобы Tab не вывел его из открытого поповера. `null` —
 * нажатие не наше, платформа разбирается сама.
 *
 * Круг замыкается только НА КРАЯХ панели: с последнего органа управления Tab
 * приводит к первому, с первого Shift+Tab — к последнему. В середине порядок
 * табуляции остаётся платформенным, и вложенные виджеты со своей раскладкой
 * фокуса (roving tabindex календаря, список `Select` с `aria-activedescendant`)
 * работают ровно как без поповера. Перебирать весь путь самим значило бы
 * заново реализовать порядок табуляции — вместе с группой радиокнопок, где
 * платформа пропускает невыбранные, и положительным `tabindex`.
 *
 * Края считаются положением в документе, а не совпадением узлов: фокус может
 * стоять и на непроходимом Tab'ом узле — на самой панели сразу после открытия
 * или на дне календаря, до которого дошли стрелками. Такой узел за первым
 * органом управления по документу — тот же край. Порядок документа тут не
 * равен порядку табуляции: положительный `tabindex` внутри панели сдвинул бы
 * края, и круг замкнулся бы не туда. Кит такого не делает нигде, а платить за
 * это разбором всего порядка табуляции дороже, чем назвать ограничение.
 *
 * Пустая панель (в поповер положили одни надписи) сворачивает круг в себя: обе
 * стороны отдают саму панель, и фокус с неё не уходит.
 *
 * Нажатие не из панели — не наше: `null`. В React синтетические события
 * всплывают по дереву компонентов, а не по DOM, поэтому Tab из вложенного
 * поповера, уехавшего своим порталом, приходит и в слой внешнего; его круг —
 * его дело, а внешний, приняв это нажатие за своё, утащил бы фокус из чужой
 * открытой панели к себе. Во Vue телепорт всплывает по DOM и такое нажатие
 * сюда не доходит вовсе — правило выравнивает адаптеры.
 *
 * Обработанное нажатие (`defaultPrevented`) пропускается — та же
 * договорённость, что у `shouldPopoverTakeEscape`: виджет внутри вправе взять
 * Tab себе, и тогда решение за ним.
 */
export const resolvePopoverTabTarget = (
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'defaultPrevented'>,
  panel: HTMLElement,
  from: HTMLElement | null,
): HTMLElement | null => {
  if (event.key !== 'Tab' || event.defaultPrevented || from === null || !panel.contains(from)) {
    return null;
  }
  const tabbable = Array.from(panel.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)).filter(
    isTabbable,
  );
  // Панель — запасной край: она с `tabindex="-1"`, фокус на ней держится.
  const first = tabbable[0] ?? panel;
  const last = tabbable[tabbable.length - 1] ?? panel;
  if (event.shiftKey) {
    return isAtOrBefore(from, first) ? last : null;
  }
  return isAtOrAfter(from, last) ? first : null;
};

/**
 * Брать ли поповеру это нажатие как «закрыться по Esc».
 *
 * Пропускает два случая:
 * - Esc уже обработан (`defaultPrevented`). Договорённость кита: внутренний
 *   обработчик идёт первым и зовёт `preventDefault`, внешний на это смотрит
 *   (шторка, 1674fde). Список `Select`, вложенный поповер, поле со своим Esc
 *   закрывают своё — и поповер вместе с ними не схлопывается;
 * - поверх открыта чужая модалка (`dialog:modal`, в которой якоря нет): гард
 *   навигации, модалка второго слоя. Всё вне неё инертно, поповер тоже, и Esc
 *   принадлежит ей. Перехвати его поповер со своим `preventDefault` — и
 *   платформа не отменила бы модалку, Esc пришлось бы жать дважды. Правило то
 *   же, что у шторки (`hasModalDialogOpen`), с одной поправкой: модалка, в
 *   которой стоит якорь, — дом поповера, а не помеха ему
 *   (`resolveSelectDropdownTarget` уносит его в неё же).
 *
 * `:modal` в jsdom не совпадает никогда — в тестах поиск модалок подменяют.
 */
export const shouldPopoverTakeEscape = (
  event: Pick<KeyboardEvent, 'key' | 'defaultPrevented'>,
  anchor: HTMLElement,
): boolean => {
  if (event.key !== 'Escape' || event.defaultPrevented) {
    return false;
  }
  try {
    const modals = anchor.ownerDocument.querySelectorAll('dialog:modal');
    return !Array.from(modals).some((dialog) => !dialog.contains(anchor));
  } catch {
    // Движок без `:modal` бросает SyntaxError на querySelectorAll. Считаем, что
    // модалки нет, — тот же выбор, что у `hasModalDialogOpen`: иначе Esc не
    // закрывал бы поповер вовсе.
    return true;
  }
};

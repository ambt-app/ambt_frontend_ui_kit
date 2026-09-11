import {
  planSelectDropdownPosition,
  resolveSelectDropdownTarget,
  SELECT_DROPDOWN_GAP,
  SELECT_DROPDOWN_VIEWPORT_MARGIN,
} from '../Select';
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

export const resolvePopoverView = ({ className }: PopoverViewInput): PopoverView => ({
  layerClassName: popoverClassNames.layer,
  panelClassName: [popoverClassNames.panel, className].filter(Boolean).join(' '),
});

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
 */
export const planPopoverPosition = ({
  anchor,
  viewport,
  width,
  contentHeight,
  gap = POPOVER_GAP,
  margin = POPOVER_VIEWPORT_MARGIN,
}: PopoverPlanInput): PopoverPlan => {
  const panelWidth = fitPopoverWidth(width, viewport.width, margin);
  const shiftGap = gap - SELECT_DROPDOWN_GAP;
  const shiftMargin = margin - SELECT_DROPDOWN_VIEWPORT_MARGIN;

  const select = planSelectDropdownPosition({
    anchor: {
      top: anchor.top - shiftGap - shiftMargin,
      bottom: anchor.bottom + shiftGap - shiftMargin,
      left: anchor.left - shiftMargin,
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
 * узел с фокусом, отдаёт его `body`. Сюда же попадает щелчок мимо — нажатие на
 * нефокусируемый перехватчик уводит фокус в `body` (или в `<dialog>`, в который
 * уехал поповер). Если же фокус к закрытию стоит на чём-то живом, его перевёл
 * туда потребитель, и отнимать его обратно нельзя.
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

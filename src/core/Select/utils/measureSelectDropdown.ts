import { selectClassNames } from '../classNames';
import {
  planSelectDropdownPosition,
  SELECT_DROPDOWN_VISIBLE_OPTIONS,
  SELECT_DROPDOWN_WIDE_WIDTH,
} from '../logic';
import type { SelectDropdownAlign, SelectDropdownPlan, SelectDropdownWidth } from '../model/types';

export interface MeasureSelectDropdownOptions {
  fitContent?: boolean;
  /** Ширина панели: `wide` — не уже `SELECT_DROPDOWN_WIDE_WIDTH`. */
  width?: SelectDropdownWidth;
  /** Край поля, к которому прижата панель. */
  align?: SelectDropdownAlign;
}

/**
 * Высота содержимого списка от его верха до низа `count`-го пункта; меньше
 * пунктов — до низа последнего. Не сумма высот пунктов: между ними стоят
 * отбивки групп пикера (`separatorBefore`, поля 4 + линия + 4), и сумма их
 * теряла — панель выходила ниже своего списка на 9 на каждую отбивку, и при
 * двух–пяти пунктах появлялась полоса прокрутки.
 */
const optionsHeight = (scroller: HTMLElement, count: number, paddingTop: number): number => {
  const options = scroller.querySelectorAll<HTMLElement>(`.${selectClassNames.option}`);
  const last = options[Math.min(count, options.length) - 1];
  if (!last) {
    return 0;
  }
  // Верх содержимого — под рамкой и верхним полем прокрутки; `scrollTop`
  // возвращает его к началу списка, если тот уже прокручен.
  const contentTop =
    scroller.getBoundingClientRect().top + scroller.clientTop + paddingTop - scroller.scrollTop;
  return last.getBoundingClientRect().bottom - contentTop;
};

/**
 * Снимает размеры поля и панели и считает по ним координаты.
 *
 * Панель на момент замера уже в документе: без этого не узнать ни высоту пункта
 * (она зависит от того, есть ли у него пояснение), ни собственные отступы. Чтобы
 * замер не упирался в ранее выставленный `max-height`, ограничение на время
 * чтения снимается — вызов идёт из layout-эффекта, до отрисовки кадра.
 *
 * `fitContent` — панель вправе расти до самого широкого пункта (компактное
 * поле): тогда снимается и её естественная ширина. `width` и `align` уходят в
 * план как есть (`dropdownWidth` / `dropdownAlign` селекта).
 */
export const measureSelectDropdown = (
  field: HTMLElement,
  list: HTMLElement,
  { fitContent = false, width = 'field', align = 'start' }: MeasureSelectDropdownOptions = {},
): SelectDropdownPlan => {
  // Отступ снимаем с прокручиваемого узла, а рамку — с панели: с переносом
  // прокрутки внутрь они разъехались по разным элементам, а в высоту нужны оба.
  const scroller = list.querySelector<HTMLElement>(`.${selectClassNames.list}`) ?? list;
  // Прокрутку списка снимаем ДО max-height и возвращаем руками: пока панель без
  // ограничения, список разжимается до полной высоты, и браузер обнуляет его
  // scrollTop — иначе перезамер (смена фильтра, ресайз) сбрасывал бы список в
  // начало из-под пользователя.
  const previousScrollTop = scroller.scrollTop;
  const previousMaxHeight = list.style.maxHeight;
  list.style.maxHeight = '';

  const scrollerStyles = getComputedStyle(scroller);
  const paddingTop = Number.parseFloat(scrollerStyles.paddingTop || '0');
  const padding = paddingTop + Number.parseFloat(scrollerStyles.paddingBottom || '0');
  const panelStyles = getComputedStyle(list);
  const borders =
    Number.parseFloat(panelStyles.borderTopWidth || '0') +
    Number.parseFloat(panelStyles.borderBottomWidth || '0');

  // scrollHeight уже включает паддинги, но не рамки; план считаем по border-box.
  const contentHeight = list.scrollHeight + borders;
  const items = optionsHeight(scroller, SELECT_DROPDOWN_VISIBLE_OPTIONS, paddingTop);
  // Строка состояния строк пикера («Показаны первые 20…») стоит под списком, а не
  // в нём, и в предел пяти пунктов входит целиком: иначе панель срезала бы её.
  const footer = list.querySelector<HTMLElement>(`.${selectClassNames.footer}`);
  const footerHeight = footer ? footer.getBoundingClientRect().height : 0;
  const visibleHeight = items > 0 ? items + padding + borders + footerHeight : 0;

  // Естественная ширина: без ширины прошлого плана и от левого края вьюпорта.
  // Fixed-блок с width:auto ужимается по содержимому, но не шире вьюпорта, —
  // это и есть ширина самого широкого пункта. Предел по вьюпорту ставит план.
  let contentWidth = 0;
  if (fitContent) {
    const previousWidth = list.style.width;
    const previousLeft = list.style.left;
    list.style.width = '';
    list.style.left = '0px';
    contentWidth = list.getBoundingClientRect().width;
    list.style.width = previousWidth;
    list.style.left = previousLeft;
  }

  list.style.maxHeight = previousMaxHeight;
  scroller.scrollTop = previousScrollTop;

  const rect = field.getBoundingClientRect();

  return planSelectDropdownPosition({
    anchor: { top: rect.top, bottom: rect.bottom, left: rect.left, width: rect.width },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    contentHeight,
    visibleHeight,
    contentWidth,
    minWidth: width === 'wide' ? SELECT_DROPDOWN_WIDE_WIDTH : 0,
    align,
  });
};

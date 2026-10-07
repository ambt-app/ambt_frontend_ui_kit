import { selectClassNames } from '../classNames';
import { planSelectDropdownPosition, SELECT_DROPDOWN_VISIBLE_OPTIONS } from '../logic';
import type { SelectDropdownPlan } from '../model/types';

/** Сумма высот первых `count` пунктов; меньше пунктов — сумма всех. */
const optionsHeight = (list: HTMLElement, count: number): number =>
  Array.from(list.querySelectorAll<HTMLElement>(`.${selectClassNames.option}`))
    .slice(0, count)
    .reduce((sum, option) => sum + option.getBoundingClientRect().height, 0);

/**
 * Снимает размеры поля и панели и считает по ним координаты.
 *
 * Панель на момент замера уже в документе: без этого не узнать ни высоту пункта
 * (она зависит от того, есть ли у него пояснение), ни собственные отступы. Чтобы
 * замер не упирался в ранее выставленный `max-height`, ограничение на время
 * чтения снимается — вызов идёт из layout-эффекта, до отрисовки кадра.
 *
 * `fitContent` — панель вправе расти до самого широкого пункта (компактное
 * поле): тогда снимается и её естественная ширина.
 */
export const measureSelectDropdown = (
  field: HTMLElement,
  list: HTMLElement,
  { fitContent = false }: { fitContent?: boolean } = {},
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
  const padding =
    Number.parseFloat(scrollerStyles.paddingTop || '0') +
    Number.parseFloat(scrollerStyles.paddingBottom || '0');
  const panelStyles = getComputedStyle(list);
  const borders =
    Number.parseFloat(panelStyles.borderTopWidth || '0') +
    Number.parseFloat(panelStyles.borderBottomWidth || '0');

  // scrollHeight уже включает паддинги, но не рамки; план считаем по border-box.
  const contentHeight = list.scrollHeight + borders;
  const items = optionsHeight(list, SELECT_DROPDOWN_VISIBLE_OPTIONS);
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
  });
};

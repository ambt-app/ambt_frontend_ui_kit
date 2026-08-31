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
 */
export const measureSelectDropdown = (
  field: HTMLElement,
  list: HTMLElement,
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
  const visibleHeight = items > 0 ? items + padding + borders : 0;

  list.style.maxHeight = previousMaxHeight;
  scroller.scrollTop = previousScrollTop;

  const rect = field.getBoundingClientRect();

  return planSelectDropdownPosition({
    anchor: { top: rect.top, bottom: rect.bottom, left: rect.left, width: rect.width },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    contentHeight,
    visibleHeight,
  });
};

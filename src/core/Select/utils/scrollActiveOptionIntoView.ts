import { selectClassNames } from '../classNames';
import { resolveActiveOptionScrollTop } from '../logic';

/**
 * Доводит активный пункт до видимой зоны списка.
 *
 * Единственное место, которое трогает прокрутку списка руками. Вся арифметика
 * живёт в `resolveActiveOptionScrollTop` — здесь только снятие геометрии, чтобы
 * решение о прокрутке проверялось тестами без браузера.
 *
 * Панель передаётся целиком, а не список: адаптеры держат ref именно на неё,
 * и знание о том, какой узел внутри прокручивается, остаётся в ядре.
 *
 * Возвращает, нашёлся ли активный пункт. Адаптеру это нужно, чтобы не снимать
 * просьбу о прокрутке впустую: класс активного пункта появляется в разметке
 * тем рендером, который коммитит новый индекс, и попасть в промежуток можно.
 */
export const scrollActiveOptionIntoView = (panel: HTMLElement | null): boolean => {
  const list = panel?.querySelector<HTMLElement>(`.${selectClassNames.list}`);
  const option = list?.querySelector<HTMLElement>(`.${selectClassNames.optionActive}`);
  if (!list || !option) {
    return false;
  }

  const styles = getComputedStyle(list);
  const listRect = list.getBoundingClientRect();
  const optionRect = option.getBoundingClientRect();

  list.scrollTop = resolveActiveOptionScrollTop({
    scrollTop: list.scrollTop,
    clientHeight: list.clientHeight,
    paddingTop: Number.parseFloat(styles.paddingTop || '0'),
    paddingBottom: Number.parseFloat(styles.paddingBottom || '0'),
    // Рамок у списка нет, поэтому border-box совпадает с padding-box, и разница
    // верхов вместе с текущей прокруткой даёт смещение от начала контента.
    optionTop: optionRect.top - listRect.top + list.scrollTop,
    optionHeight: optionRect.height,
  });

  return true;
};

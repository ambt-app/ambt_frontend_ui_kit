/**
 * Полная высота панели по границе рамки — такая, какой панель была бы без
 * ограничений прошлого плана.
 *
 * Панель на момент замера уже в документе: высоту содержимого (строки
 * календаря, число пунктов меню, подменю вместо списка) иначе не узнать. На
 * время чтения с неё снимаются два ограничения и ставятся обратно:
 * - `max-height` — чтобы замер не упёрся в ограничение прошлого плана;
 * - ширина ставится итоговой — высота зависит от переносов, а переносы от
 *   ширины. На первом замере панель ещё без ширины, и без этого мерилась бы
 *   по содержимому.
 *
 * Вызов идёт из layout-эффекта (React) или после `nextTick` (Vue), до отрисовки
 * кадра, — промежуточное состояние на экран не попадает. Общий шаг замера
 * поповера и меню: оба держат одну и ту же поверхность и ставят её по плану
 * `planPopoverPosition`.
 */
export const readPanelContentHeight = (panel: HTMLElement, width: number): number => {
  const previousMaxHeight = panel.style.maxHeight;
  const previousWidth = panel.style.width;
  // Прокрутку снимаем ДО снятия max-height и возвращаем руками: разжатая
  // панель обнуляет scrollTop, и перезамер на ресайзе сбрасывал бы её в начало.
  const previousScrollTop = panel.scrollTop;
  panel.style.maxHeight = '';
  panel.style.width = `${width}px`;

  const styles = getComputedStyle(panel);
  const borders =
    Number.parseFloat(styles.borderTopWidth || '0') +
    Number.parseFloat(styles.borderBottomWidth || '0');
  // scrollHeight включает паддинги, но не рамки; план считаем по border-box.
  const contentHeight = panel.scrollHeight + borders;

  panel.style.maxHeight = previousMaxHeight;
  panel.style.width = previousWidth;
  panel.scrollTop = previousScrollTop;

  return contentHeight;
};

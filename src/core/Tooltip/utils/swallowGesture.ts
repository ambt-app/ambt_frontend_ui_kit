/** События одного нажатия после `pointerdown` — всё, на чём строят действие. */
const GESTURE_EVENTS = [
  'mousedown',
  'pointerup',
  'mouseup',
  'click',
  'auxclick',
  'contextmenu',
  'dragstart',
] as const;

/**
 * Гасит остаток начатого нажатия: то, что оказалось под курсором к его концу, не
 * получает ни `click`, ни перетаскивания, ни фокуса (его ставит `mousedown`).
 *
 * Сам `pointerdown` не отменяется: отмена убирает `mousedown`, но не фокус и не
 * `click`. Слушатели на окне в захвате — раньше любых чужих.
 */
export const swallowGesture = (view: Window): void => {
  const swallow = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === 'pointerup') {
      // `click` и `contextmenu` идут следом в том же такте; а не придут — следующее
      // действие уже не наше.
      view.setTimeout(release);
    }
  };
  const release = (): void => {
    for (const type of GESTURE_EVENTS) {
      view.removeEventListener(type, swallow, true);
    }
    view.removeEventListener('pointercancel', release, true);
    view.removeEventListener('pointerdown', release, true);
  };
  for (const type of GESTURE_EVENTS) {
    view.addEventListener(type, swallow, true);
  }
  view.addEventListener('pointercancel', release, true);
  // Отпустили за окном — `pointerup` не пришёл: новое нажатие снимает гашение.
  view.addEventListener('pointerdown', release, true);
};

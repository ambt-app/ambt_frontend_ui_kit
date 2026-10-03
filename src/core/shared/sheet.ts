/**
 * Лист снизу — общий вид выпадающих ролей кита на узком экране (ADR-058).
 *
 * Правило одно на все роли, которые раскрывают выбор: `Menu` (ADR-035),
 * `Select` и `Popover`. На широком окне — панель у якоря, уже 768 — лист во
 * всю ширину над затемнением. Здесь живёт то, что у ролей общее: граница,
 * разрешение оси `presentation`, классы слоя и подъём листа над экранной
 * клавиатурой.
 */

/**
 * Граница листа снизу: `max-width: 767px` (прототип :1911). Та же запись, что у
 * `layout.scss` и модалки кита, — чтобы роли и каркас переключались на одной
 * ширине, в том числе на дробной при масштабе страницы.
 */
export const SHEET_MEDIA_QUERY = '(max-width: 767px)';

/**
 * Как рисовать выпадающую роль.
 *
 * - `auto` — по ширине окна: панель от 768, лист снизу уже. Переход через
 *   границу открытую роль не закрывает, а меняет её вид;
 * - `panel` / `sheet` — вид задан потребителем: витрина, тест или экран,
 *   который сам решает раскладку (узкая боковая колонка на широком окне,
 *   своя граница мобилы у приложения).
 */
export type SheetPresentation = 'auto' | 'panel' | 'sheet';

/** Вид, в котором роль нарисована сейчас. */
export type SheetResolvedPresentation = 'panel' | 'sheet';

export const resolveSheetPresentation = (
  presentation: SheetPresentation,
  matchesSheetQuery: boolean,
): SheetResolvedPresentation => {
  if (presentation === 'auto') {
    return matchesSheetQuery ? 'sheet' : 'panel';
  }
  return presentation;
};

/**
 * Классы слоя листа: во весь экран, затемнение и поверхность над ним. Литералы,
 * а не импорт CSS-модуля, — по той же причине, что у остальных ролей
 * (`classNames.ts` рядом с ними). Правила — `core/ActionSheet/styles.scss`.
 *
 * Поверхность листа — `ActionSheet`: ручка, заголовок, фон `--sfM`, верхние
 * радиусы. Слой и поверхность у ролей общие, а `z-index`-фолбэк у каждой свой
 * и стоит модификатором роли.
 */
export const sheetClassNames = {
  layer: 'ambt-sheet',
  backdrop: 'ambt-sheet__backdrop',
  surface: 'ambt-sheet__surface',
  /**
   * Поверхность листа выбора (`Select`, поповер): шапка стоит на месте,
   * прокручивается содержимое под ней. У меню прокручивается лист целиком.
   */
  surfacePinned: 'ambt-sheet__surface--pinned',
  /**
   * Содержимое листа под ручкой и заголовком. Колонка, которая отдаёт высоту
   * списку внутри: строка поиска стоит на месте, прокручивается только список.
   */
  content: 'ambt-sheet__content',
} as const;

/**
 * Сколько пикселей снизу окна закрыто экранной клавиатурой.
 *
 * Слой стоит `position: fixed` и отсчитывается от layout viewport, а не от
 * видимой области. Клавиатура iOS layout viewport не ужимает — она уменьшает
 * только visual viewport, и лист, прижатый к низу слоя, уходит под неё целиком
 * вместе со строкой поиска, в которую человек только что начал набирать.
 * Разница между высотой окна и нижней кромкой visual viewport — ровно
 * перекрытая полоса.
 *
 * Меньше пикселя — шум округления при масштабе, а не клавиатура.
 */
export const resolveSheetKeyboardInset = (
  innerHeight: number,
  viewport: { height: number; offsetTop: number } | null | undefined,
): number => {
  if (!viewport) {
    return 0;
  }
  const covered = innerHeight - (viewport.height + viewport.offsetTop);
  return covered >= 1 ? Math.round(covered) : 0;
};

/**
 * Держит лист над экранной клавиатурой, пока слой открыт. Возвращает отписку.
 *
 * Слушает `visualViewport` (`resize` — клавиатура выехала или уехала, `scroll` —
 * браузер сдвинул визуальную область к полю ввода) и отдаёт перекрытую полосу
 * нижнему полю слоя: слой — колонка, прижатая к низу, и лист встаёт ровно над
 * клавиатурой. Инлайн-стилем, а не CSS-переменной: словарь стилей кита держит
 * только токены осей и переменные каркаса (`scripts/styles-check.mjs`), а
 * значение здесь не токен, а замер. Без `visualViewport` (старые браузеры,
 * jsdom) ничего не делает: там клавиатура, как и раньше, ужимает само окно.
 */
export const trackSheetKeyboardInset = (layer: HTMLElement | null): (() => void) => {
  const view = layer?.ownerDocument.defaultView;
  const viewport = view?.visualViewport;
  if (!layer || !view || !viewport) {
    return () => undefined;
  }
  const sync = (): void => {
    const inset = resolveSheetKeyboardInset(view.innerHeight, viewport);
    layer.style.paddingBottom = inset > 0 ? `${inset}px` : '';
  };
  sync();
  viewport.addEventListener('resize', sync);
  viewport.addEventListener('scroll', sync);
  return () => {
    viewport.removeEventListener('resize', sync);
    viewport.removeEventListener('scroll', sync);
    layer.style.paddingBottom = '';
  };
};

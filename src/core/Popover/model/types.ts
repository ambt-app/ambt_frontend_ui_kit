import type { SheetDetent } from '../../Modal/sheet';
import type { SheetResolvedPresentation } from '../../shared/sheet';

/**
 * Почему поповер просит закрыться: щелчок мимо панели или Esc.
 *
 * Причина нужна потребителю: закрытие щелчком мимо может, например, сбросить
 * набранный фильтр, а Esc — нет. Кит решения не принимает, только сообщает.
 */
export type PopoverCloseReason = 'outside' | 'escape';

/**
 * Прямоугольник якоря в координатах вьюпорта (`getBoundingClientRect`).
 *
 * Точка курсора — тот же прямоугольник нулевого размера: `top === bottom`,
 * `left === right`.
 */
export interface PopoverAnchor {
  top: number;
  bottom: number;
  left: number;
  /** Правая кромка. Нужна выравниванию `align: 'end'`; без неё край — `left`. */
  right?: number;
}

export interface PopoverViewport {
  width: number;
  height: number;
}

/**
 * По какой кромке якоря выравнивается панель: левой (`start`) или правой
 * (`end`). Правое — у меню «⋯»: панель уходит под карточку, а не за её край
 * (прототип :2207, `r.right - W`).
 */
export type PopoverAlign = 'start' | 'end';

/**
 * Правило переворота.
 *
 * - `larger-side` — правило `Select`: вниз, пока панель там помещается; не
 *   помещается, а сверху места больше — вверх, и панель ужимается до стороны.
 * - `overflow` — правило контекстного меню прототипа (:2208, :2217): вверх, как
 *   только панель не влезает вниз, независимо от места сверху; верх при этом не
 *   поднимается выше отступа от края, даже если панель наедет на якорь.
 */
export type PopoverFlip = 'larger-side' | 'overflow';

export interface PopoverPlanInput {
  anchor: PopoverAnchor;
  viewport: PopoverViewport;
  /** Желаемая ширина панели. У края окна она ужимается, а не вылезает за него. */
  width: number;
  /** ЗАМЕРЕННАЯ высота панели по границе рамки, если её ничем не ограничивать. */
  contentHeight: number;
  /** Зазор между якорем и панелью. По умолчанию — `POPOVER_GAP`. */
  gap?: number;
  /** Отступ панели от края окна. По умолчанию — `POPOVER_VIEWPORT_MARGIN`. */
  margin?: number;
  /** Кромка якоря, по которой встаёт панель. По умолчанию — `start`. */
  align?: PopoverAlign;
  /** Правило переворота. По умолчанию — `larger-side`, как у `Select`. */
  flip?: PopoverFlip;
}

/**
 * Готовые координаты панели: адаптеру остаётся положить их в инлайн-стиль
 * (`resolvePopoverPanelStyle`).
 *
 * Посчитаны обе кромки, `top` и `bottom`, но держится панель за ту, что
 * смотрит на якорь: раскрытая вниз — за верхнюю, вверх — за нижнюю. Так панель,
 * у которой после замера поменялась высота (календарь перелистнули на
 * шестинедельный месяц, фильтр сократил список), растёт и сжимается ОТ якоря и
 * не отрывается от него.
 */
export interface PopoverPlan {
  left: number;
  /** Верхняя кромка от верха окна. */
  top: number;
  /** Нижняя кромка от низа окна. */
  bottom: number;
  width: number;
  /** Всё место на выбранной стороне: больше панель не вырастет, дальше — прокрутка. */
  maxHeight: number;
  /** Куда раскрылась панель: вниз от якоря или вверх над ним. */
  placement: 'bottom' | 'top';
}

/**
 * Инлайн-стиль панели. Тип узкий, а не `Record<string, string>`: так он без
 * приведения ложится и в `CSSProperties` React, и в `StyleValue` Vue.
 *
 * Псевдоним, а не `interface`, намеренно: у `CSSProperties` Vue есть индекс
 * `--${string}` для кастомных свойств, а неявную индексную сигнатуру получает
 * только псевдоним объектного типа — интерфейс туда не присваивается.
 */
export type PopoverPanelStyle = {
  left?: string;
  top?: string;
  bottom?: string;
  width?: string;
  maxHeight?: string;
  visibility?: 'hidden';
};

/** Всё, что нужно ядру для расчёта вида поповера, без типов конкретного фреймворка. */
export interface PopoverViewInput {
  /** Класс потребителя. Ложится на панель: поверхность — она, а не перехватчик. */
  className?: string;
  /**
   * Вид поповера сейчас — уже разрешённый адаптером по оси `presentation`
   * (`resolveSheetPresentation`): панель у якоря или лист снизу (ADR-058).
   */
  presentation?: SheetResolvedPresentation;
  /**
   * Положение листа (L3-24g): класс поверхности. Держит адаптер, двигает ядро
   * (`controlSheet`). В панели не действует. По умолчанию — свёрнут.
   */
  detent?: SheetDetent;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface PopoverView {
  /**
   * Перехватчик щелчков во весь экран. У панели он прозрачный, у листа под
   * поверхностью лежит затемнение (`sheetBackdropClassName`).
   */
  layerClassName: string;
  /** Сама панель у якоря или поверхность листа. */
  panelClassName: string;
  /** Затемнение листа. Узел без роли: щелчок мимо закрывает слой, как у панели. */
  sheetBackdropClassName: string;
  /** Подписанный выход из листа после заголовка (K-09). В панели его нет. */
  sheetExitClassName: string;
  /**
   * Заголовок листа — оформление `ActionSheet`. Ручку адаптер рисует по
   * `resolveSheetHandleView`: она кнопка положения (L3-24g).
   */
  sheetTitleClassName: string;
  /**
   * Обёртка содержимого: в листе — колонка под ручкой и заголовком, в панели —
   * узел без коробки. Одна и та же в обоих видах, чтобы содержимое при смене
   * вида не пересоздавалось.
   */
  bodyClassName: string;
  /** Поповер нарисован листом снизу. */
  isSheet: boolean;
}

/**
 * Почему поповер просит закрыться: щелчок мимо панели или Esc.
 *
 * Причина нужна потребителю: закрытие щелчком мимо может, например, сбросить
 * набранный фильтр, а Esc — нет. Кит решения не принимает, только сообщает.
 */
export type PopoverCloseReason = 'outside' | 'escape';

/** Прямоугольник якоря в координатах вьюпорта (`getBoundingClientRect`). */
export interface PopoverAnchor {
  top: number;
  bottom: number;
  left: number;
}

export interface PopoverViewport {
  width: number;
  height: number;
}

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
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface PopoverView {
  /** Прозрачный перехватчик щелчков во весь экран. */
  layerClassName: string;
  /** Сама панель у якоря. */
  panelClassName: string;
}

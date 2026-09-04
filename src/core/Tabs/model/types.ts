/**
 * Вид ряда. Два значения покрывают три облика из прототипа: `underline` — ряд
 * разделов и лента колонок канбана (они отличаются только начинкой пунктов),
 * `segmented` — переключатель в рамке-контейнере.
 *
 * Отдельного компонента `Segmented` нет намеренно: у обоих одна семантика
 * (`tablist`), одна клавиатура и одна связь с панелью — разное только
 * оформление.
 */
export type TabsVariant = 'underline' | 'segmented';

/**
 * Тон точки слева от подписи. Тона кита, а не домен потребителя: категория
 * колонки канбана (`todo`/`in_progress`/`done`) — понятие трекера, и в ките ему
 * не место. Потребитель отображает свой словарь в эти три тона сам.
 */
export type TabsDot = 'neutral' | 'accent' | 'ok';

/** Пункт ряда. */
export interface TabsItem {
  /**
   * Стабильный идентификатор: из него собираются `id` кнопки и связь с панелью,
   * поэтому он обязан переживать перерисовку. Индекс массива не подходит —
   * вставка пункта в начало переклеила бы связи.
   */
  id: string;
  label: string;
  /** Счётчик справа от подписи. Без него лента колонок канбана не выражается. */
  count?: number;
  /** Точка-цвет слева от подписи. */
  dot?: TabsDot;
  disabled?: boolean;
}

/** Всё, что нужно ядру для расчёта вида ряда, без типов конкретного фреймворка. */
export interface TabsViewInput {
  variant?: TabsVariant;
  /**
   * Ряд прокручивается по горизонтали. Лента колонок на мобиле шире экрана, и
   * без прокрутки последняя колонка становится недостижимой.
   */
  scrollable?: boolean;
  className?: string;
}

/** Всё, что нужно ядру для расчёта вида одного пункта. */
export interface TabsItemViewInput {
  variant?: TabsVariant;
  active?: boolean;
  disabled?: boolean;
  dot?: TabsDot;
}

/** Готовая модель ряда: адаптеру остаётся разложить её по атрибутам. */
export interface TabsView {
  className: string;
}

/** Готовая модель пункта. */
export interface TabsItemView {
  className: string;
  labelClassName: string;
  countClassName: string;
  /** Пусто, когда точки у пункта нет. */
  dotClassName: string;
}

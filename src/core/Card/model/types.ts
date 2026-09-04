/** HTML-тег заголовка карточки (узкий union, как у Text). */
export type CardTitleTag = 'p' | 'div' | 'h2' | 'h3' | 'h4';

/** Всё, что нужно ядру для расчёта вида карточки, без типов конкретного фреймворка. */
export interface CardViewInput {
  hasTitle?: boolean;
  hasActions?: boolean;
  hasContent?: boolean;
  /**
   * Карточка отвечает на наведение и на фокус контрола внутри. Саму
   * кликабельность ось не даёт: чем открывается карточка — растянутой ссылкой
   * или обработчиком — знает потребитель, а как отзывается поверхность,
   * знает язык.
   */
  interactive?: boolean;
  /** Тег заголовка. По умолчанию `p`. */
  titleAs?: CardTitleTag;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface CardView {
  className: string;
  showHeader: boolean;
  showTitle: boolean;
  showActions: boolean;
  showContent: boolean;
  titleTag: CardTitleTag;
}

export type SelectVariant = 'default' | 'multi' | 'search' | 'multi-search';

/**
 * Размер поля. `compact` — селект статуса в шапке шторки задачи (прототип
 * :1087–1092): моно-капс 11px без подписи, поэтому имя списку даёт только
 * `aria-label`. На листе состояний D3 (:1685) тот же селект нарисован мельче
 * (10.5px, 4px 8px), но это span-макет, а не селект: берётся живая шторка —
 * роль, а не частота (ADR-032, решения 2–3).
 */
export type SelectSize = 'default' | 'compact';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Вторая строка пункта — пояснение под подписью. */
  hint?: string;
  /** Цветовой образец слева: любое валидное значение `background`. */
  swatch?: string;
  /**
   * Короткая мета справа в строке пункта: «текущий», ключ доски, «новая»
   * (прототип :1154). Не путать с `hint` — тот стоит второй строкой под подписью.
   */
  meta?: string;
  /**
   * Инициалы на плашке 20×20 слева — пункт исполнителя (прототип :1152). Своя
   * роль пункта, а не `Avatar` 20: у того кегль 8, у пункта списка — 9.
   */
  initials?: string;
}

/** Прямоугольник поля-якоря в координатах вьюпорта (`getBoundingClientRect`). */
export interface SelectDropdownAnchor {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

export interface SelectDropdownViewport {
  width: number;
  height: number;
}

export interface SelectDropdownPlanInput {
  anchor: SelectDropdownAnchor;
  viewport: SelectDropdownViewport;
  /** Высота панели по границе рамки, если её ничем не ограничивать. */
  contentHeight: number;
  /**
   * Высота панели на `SELECT_DROPDOWN_VISIBLE_OPTIONS` пунктов.
   * `0` (или меньше) — ограничения по числу пунктов нет.
   */
  visibleHeight?: number;
}

/** Готовые координаты панели: адаптеру остаётся положить их в инлайн-стиль. */
export interface SelectDropdownPlan {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  /** Куда раскрылась панель: вниз от поля или вверх над ним. */
  placement: 'bottom' | 'top';
}

/** Всё, что нужно ядру для расчёта вида Select, без типов конкретного фреймворка. */
export interface SelectViewInput {
  variant?: SelectVariant;
  disabled?: boolean;
  hasError?: boolean;
  open?: boolean;
  className?: string;
  /** Встроенный режим: только строка поиска и список, без поля и портала. */
  embedded?: boolean;
  size?: SelectSize;
}

/** Всё, что нужно ядру, чтобы решить, какой пункт списка активен. */
export interface SelectActiveIndexInput {
  /** Пункты в том виде, в каком их показывает список (после фильтра). */
  options: SelectOption[];
  variant?: SelectVariant;
  value: string | string[] | undefined;
  embedded?: boolean;
  /** Активный пункт на прошлом проходе; встроенный режим его бережёт. */
  current?: number;
  /** Список только что открылся или сменилась строка поиска. */
  restart?: boolean;
}

/** Геометрия для подсчёта прокрутки списка к активному пункту. */
export interface SelectOptionScrollInput {
  /** Текущая прокрутка списка. */
  scrollTop: number;
  /** Высота видимой зоны списка. */
  clientHeight: number;
  /** Отступы списка: под ними пункт заезжает под скругление панели. */
  paddingTop: number;
  paddingBottom: number;
  /** Верх пункта в координатах контента, то есть от начала прокрутки. */
  optionTop: number;
  optionHeight: number;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SelectView {
  rootClassName: string;
  labelClassName: string;
  fieldClassName: string;
  valueClassName: string;
  placeholderClassName: string;
  chipsClassName: string;
  chipsMeasureClassName: string;
  chipsOverflowClassName: string;
  iconClassName: string;
  dropdownClassName: string;
  listClassName: string;
  optionClassName: string;
  optionActiveClassName: string;
  optionSelectedClassName: string;
  optionDisabledClassName: string;
  optionTextClassName: string;
  optionLabelClassName: string;
  optionHintClassName: string;
  optionMarkClassName: string;
  optionMetaClassName: string;
  optionInitialsClassName: string;
  swatchClassName: string;
  emptyClassName: string;
  searchClassName: string;
  errorClassName: string;
  isDisabled: boolean;
  isOpen: boolean;
  isMulti: boolean;
  isSearch: boolean;
  /** Чипы в поле: у любого множественного варианта, открыт он или закрыт. */
  showChips: boolean;
  /** Search-input в поле: search всегда; multi-search — когда открыт, рядом с чипами. */
  showSearchInput: boolean;
  /** Каретка справа: есть у всех вариантов с полем, лупы в этом языке нет. */
  showChevron: boolean;
  /**
   * Глиф каретки вместо иконки. Есть только у компактного размера: там каретка —
   * текстовый ▾ 9px (прототип :1091), а не иконка поля.
   */
  chevronGlyph: string | null;
  isEmbedded: boolean;
  isCompact: boolean;
}

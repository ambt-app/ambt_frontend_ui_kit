export type SelectVariant = 'default' | 'multi' | 'search' | 'multi-search';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Вторая строка пункта — пояснение под подписью. */
  hint?: string;
  /** Цветовой образец слева: любое валидное значение `background`. */
  swatch?: string;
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
  swatchClassName: string;
  emptyClassName: string;
  searchClassName: string;
  errorClassName: string;
  isDisabled: boolean;
  isOpen: boolean;
  isMulti: boolean;
  isSearch: boolean;
  /** Чипы в поле: multi всегда; multi-search — только когда закрыт. */
  showChips: boolean;
  /** Search-input в поле: search всегда; multi-search — только когда открыт. */
  showSearchInput: boolean;
  showChevron: boolean;
  showSearchIcon: boolean;
  /** Метка `●` у выбранного пункта: у multi её роль играет Checkbox. */
  showSelectedMark: boolean;
}

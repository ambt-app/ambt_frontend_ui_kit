export type SelectVariant = 'default' | 'multi' | 'search' | 'multi-search';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Всё, что нужно ядру для расчёта вида Select, без типов конкретного фреймворка. */
export interface SelectViewInput {
  variant?: SelectVariant;
  disabled?: boolean;
  hasError?: boolean;
  open?: boolean;
  className?: string;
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
  optionClassName: string;
  optionActiveClassName: string;
  optionDisabledClassName: string;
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
}

import { selectClassNames } from './classNames';
import type { SelectOption, SelectVariant, SelectView, SelectViewInput } from './model/types';

/** Multi и multi-search хранят массив значений и опции с Checkbox. */
export const isSelectMultiVariant = (variant: SelectVariant = 'default'): boolean =>
  variant === 'multi' || variant === 'multi-search';

/** Search и multi-search фильтруют опции по query. */
export const isSelectSearchVariant = (variant: SelectVariant = 'default'): boolean =>
  variant === 'search' || variant === 'multi-search';

export const resolveSelectView = ({
  variant = 'default',
  disabled = false,
  hasError = false,
  open = false,
  className,
}: SelectViewInput): SelectView => {
  const isMulti = isSelectMultiVariant(variant);
  const isSearch = isSelectSearchVariant(variant);
  // multi-search: закрыт → чипы, открыт → search input; multi/search без переключения.
  const showChips = isMulti && (!isSearch || !open);
  const showSearchInput = isSearch && (!isMulti || open);

  return {
    rootClassName: [
      selectClassNames.root,
      isMulti ? selectClassNames.multi : null,
      isSearch ? selectClassNames.search : null,
      open ? selectClassNames.open : null,
      hasError ? selectClassNames.error : null,
      disabled ? selectClassNames.disabled : null,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    labelClassName: selectClassNames.label,
    fieldClassName: selectClassNames.field,
    valueClassName: selectClassNames.value,
    placeholderClassName: selectClassNames.placeholder,
    chipsClassName: selectClassNames.chips,
    chipsMeasureClassName: selectClassNames.chipsMeasure,
    chipsOverflowClassName: selectClassNames.chipsOverflow,
    iconClassName: [
      selectClassNames.icon,
      // Поворот только у шеврона; лупа в search не переворачивается.
      open && !isSearch ? selectClassNames.iconOpen : null,
    ]
      .filter(Boolean)
      .join(' '),
    dropdownClassName: selectClassNames.dropdown,
    optionClassName: selectClassNames.option,
    optionActiveClassName: selectClassNames.optionActive,
    optionDisabledClassName: selectClassNames.optionDisabled,
    emptyClassName: selectClassNames.empty,
    searchClassName: selectClassNames.searchInput,
    errorClassName: selectClassNames.errorMessage,
    isDisabled: disabled,
    isOpen: open,
    isMulti,
    isSearch,
    showChips,
    showSearchInput,
    showChevron: !isSearch,
    showSearchIcon: isSearch,
  };
};

/** Нормализует value под вариант: multi / multi-search → string[], иначе → string | undefined. */
export const normalizeSelectValue = (
  variant: SelectVariant,
  value: string | string[] | undefined,
): string | string[] | undefined => {
  if (isSelectMultiVariant(variant)) {
    if (value === undefined) {
      return [];
    }
    return Array.isArray(value) ? value : [value];
  }
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
};

export const isSelectOptionSelected = (
  variant: SelectVariant,
  value: string | string[] | undefined,
  optionValue: string,
): boolean => {
  const normalized = normalizeSelectValue(variant, value);
  if (isSelectMultiVariant(variant)) {
    return Array.isArray(normalized) && normalized.includes(optionValue);
  }
  return normalized === optionValue;
};

/** Переключает выбранное значение; для single возвращает optionValue, для multi — массив. */
export const toggleSelectValue = (
  variant: SelectVariant,
  value: string | string[] | undefined,
  optionValue: string,
): string | string[] => {
  if (isSelectMultiVariant(variant)) {
    const current = (normalizeSelectValue(variant, value) as string[]) ?? [];
    return current.includes(optionValue)
      ? current.filter((item) => item !== optionValue)
      : [...current, optionValue];
  }
  return optionValue;
};

export const filterSelectOptions = (options: SelectOption[], query: string): SelectOption[] => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return options;
  }
  return options.filter((option) => option.label.toLowerCase().includes(normalized));
};

/**
 * Нужно ли фильтровать options на клиенте для search / multi-search.
 *
 * Правило:
 * - не search-вариант → не фильтруем;
 * - явный `filterOptions` всегда побеждает;
 * - иначе, если поиск «внешний» (`searchValue` controlled и/или есть `onSearchChange`) —
 *   не фильтруем (родитель отдаёт уже отфильтрованный список, async);
 * - иначе → локальная фильтрация (Storybook / простые кейсы).
 */
export const shouldFilterSelectOptionsLocally = ({
  variant,
  filterOptions,
  externalSearch,
}: {
  variant?: SelectVariant;
  filterOptions?: boolean;
  /** Родитель владеет поиском: controlled `searchValue` и/или `onSearchChange`. */
  externalSearch: boolean;
}): boolean => {
  if (!isSelectSearchVariant(variant)) {
    return false;
  }
  if (filterOptions !== undefined) {
    return filterOptions;
  }
  return !externalSearch;
};

/** Options для listbox с учётом локальной vs внешней фильтрации. */
export const getDisplayedSelectOptions = (
  options: SelectOption[],
  query: string,
  params: {
    variant?: SelectVariant;
    filterOptions?: boolean;
    externalSearch: boolean;
  },
): SelectOption[] => {
  if (!shouldFilterSelectOptionsLocally(params)) {
    return options;
  }
  return filterSelectOptions(options, query);
};

export const findSelectOption = (
  options: SelectOption[],
  value: string | undefined,
): SelectOption | undefined => {
  if (value === undefined) {
    return undefined;
  }
  return options.find((option) => option.value === value);
};

export const getSelectedSelectOptions = (
  options: SelectOption[],
  value: string | string[] | undefined,
): SelectOption[] => {
  const values = Array.isArray(value) ? value : value !== undefined ? [value] : [];
  return values
    .map((item) => options.find((option) => option.value === item))
    .filter((option): option is SelectOption => Boolean(option));
};

export interface SelectChipsOverflowPlan {
  /** Сколько чипов показать целиком. */
  visibleCount: number;
  /** Сколько уходит в `+N` (0 — все влезли). */
  overflowCount: number;
}

/**
 * Считает, сколько чипов влезает в одну строку; остаток сворачивает в overflow-чип.
 * `overflowChipWidth` — ширина заготовки `+N` (лучше мерить по `+{total}`).
 */
export const planSelectChipsOverflow = (
  chipWidths: number[],
  availableWidth: number,
  gap: number,
  overflowChipWidth: number,
): SelectChipsOverflowPlan => {
  const total = chipWidths.length;
  if (total === 0) {
    return { visibleCount: 0, overflowCount: 0 };
  }

  const sumWithGaps = (count: number) => {
    if (count <= 0) {
      return 0;
    }
    let width = 0;
    for (let i = 0; i < count; i += 1) {
      width += chipWidths[i] ?? 0;
    }
    return width + gap * (count - 1);
  };

  if (sumWithGaps(total) <= availableWidth) {
    return { visibleCount: total, overflowCount: 0 };
  }

  for (let visible = total - 1; visible >= 0; visible -= 1) {
    const overflowCount = total - visible;
    const chipsWidth = sumWithGaps(visible);
    const needed = visible === 0 ? overflowChipWidth : chipsWidth + gap + overflowChipWidth;
    if (needed <= availableWidth) {
      return { visibleCount: visible, overflowCount };
    }
  }

  return { visibleCount: 0, overflowCount: total };
};

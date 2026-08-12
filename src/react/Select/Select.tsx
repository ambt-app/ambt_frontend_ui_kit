import { ArrowIcon, SearchIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  findSelectOption,
  getDisplayedSelectOptions,
  getSelectedSelectOptions,
  isSelectMultiVariant,
  isSelectOptionSelected,
  isSelectSearchVariant,
  normalizeSelectValue,
  resolveSelectView,
  toggleSelectValue,
} from '../../core';
import { Checkbox } from '../Checkbox';
import type { SelectProps } from './model/types';
import { SelectMultiChips } from './SelectMultiChips';

export const Select: FC<SelectProps> = ({
  variant = 'default',
  options,
  value: valueProp,
  defaultValue,
  onChange,
  label,
  error,
  placeholder,
  disabled = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  searchValue: searchValueProp,
  defaultSearchValue = '',
  onSearchChange,
  filterOptions,
  emptyText = 'No options',
  className,
  id: idProp,
  ...rest
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const listboxId = `${id}-listbox`;
  const errorId = `${id}-error`;
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const isMulti = isSelectMultiVariant(variant);
  const isSearch = isSelectSearchVariant(variant);

  const isValueControlled = valueProp !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string | string[] | undefined>(
    defaultValue ?? (isMulti ? [] : undefined),
  );
  const rawValue = isValueControlled ? valueProp : uncontrolledValue;
  const value = normalizeSelectValue(variant, rawValue);

  const isOpenControlled = openProp !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = isOpenControlled ? Boolean(openProp) : uncontrolledOpen;

  const isSearchControlled = searchValueProp !== undefined;
  // onSearchChange без searchValue — тоже «внешний» поиск (async): не фильтруем локально.
  const externalSearch = isSearchControlled || onSearchChange !== undefined;
  const [uncontrolledSearch, setUncontrolledSearch] = useState(defaultSearchValue);
  const query = isSearchControlled ? searchValueProp : uncontrolledSearch;
  const [activeIndex, setActiveIndex] = useState(-1);

  const hasError = Boolean(error);
  const view = resolveSelectView({
    variant,
    disabled,
    hasError,
    open,
    className,
  });

  const defaultPlaceholder = placeholder ?? (isSearch ? 'Search...' : 'Select an option');

  const filteredOptions = useMemo(
    () =>
      getDisplayedSelectOptions(options, query, {
        variant,
        filterOptions,
        externalSearch,
      }),
    [options, query, variant, filterOptions, externalSearch],
  );

  const selectedOptions = getSelectedSelectOptions(options, value);
  const singleSelected = findSelectOption(options, typeof value === 'string' ? value : undefined);

  const setSearchQuery = (next: string) => {
    if (!isSearchControlled) {
      setUncontrolledSearch(next);
    }
    onSearchChange?.(next);
  };

  const setOpen = (next: boolean) => {
    if (view.isDisabled) {
      return;
    }
    if (!isOpenControlled) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
    if (!next) {
      setActiveIndex(-1);
      if (isSearch) {
        // Сброс query при закрытии; в controlled — через onSearchChange('').
        setSearchQuery('');
      }
    }
  };

  const setValue = (next: string | string[]) => {
    if (!isValueControlled) {
      setUncontrolledValue(next);
    }
    onChange?.(next);
  };

  const selectOption = (optionValue: string) => {
    const option = options.find((item) => item.value === optionValue);
    if (!option || option.disabled || view.isDisabled) {
      return;
    }
    const next = toggleSelectValue(variant, value, optionValue);
    setValue(next);
    if (!isMulti) {
      setOpen(false);
      // setOpen уже сбрасывает search при закрытии.
    }
  };

  const removeValue = (optionValue: string) => {
    if (!isMulti || view.isDisabled) {
      return;
    }
    const current = (normalizeSelectValue(variant, value) as string[]) ?? [];
    setValue(current.filter((item) => item !== optionValue));
  };

  // Закрытие по outside/Escape только пока open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: setOpen замыкается на актуальный open/variant
  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open && view.showSearchInput) {
      searchRef.current?.focus();
    }
  }, [open, view.showSearchInput]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const selectedIdx = filteredOptions.findIndex((option) =>
      isSelectOptionSelected(variant, value, option.value),
    );
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : filteredOptions.length > 0 ? 0 : -1);
  }, [open, filteredOptions, variant, value]);

  const moveActive = (delta: number) => {
    if (filteredOptions.length === 0) {
      return;
    }
    setActiveIndex((current) => {
      const start = current < 0 ? (delta > 0 ? -1 : 0) : current;
      let next = start;
      for (let i = 0; i < filteredOptions.length; i += 1) {
        next = (next + delta + filteredOptions.length) % filteredOptions.length;
        if (!filteredOptions[next]?.disabled) {
          return next;
        }
      }
      return current;
    });
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (view.isDisabled) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          moveActive(1);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          moveActive(-1);
        }
        break;
      case 'Enter':
      case ' ':
        // В search-input пробел — символ ввода, не выбор опции.
        if (view.showSearchInput && event.key === ' ') {
          break;
        }
        event.preventDefault();
        if (!open) {
          setOpen(true);
        } else if (activeIndex >= 0 && filteredOptions[activeIndex]) {
          selectOption(filteredOptions[activeIndex].value);
        }
        break;
      case 'Escape':
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        break;
      default:
        break;
    }
  };

  const describedBy = hasError ? errorId : undefined;
  const activeOptionId =
    activeIndex >= 0 && filteredOptions[activeIndex]
      ? `${id}-option-${filteredOptions[activeIndex].value}`
      : undefined;

  const renderChipsOrPlaceholder = () => {
    if (selectedOptions.length === 0) {
      return <span className={view.placeholderClassName}>{defaultPlaceholder}</span>;
    }
    return (
      <SelectMultiChips
        options={selectedOptions}
        disabled={view.isDisabled}
        chipsClassName={view.chipsClassName}
        chipsMeasureClassName={view.chipsMeasureClassName}
        chipsOverflowClassName={view.chipsOverflowClassName}
        onRemove={removeValue}
      />
    );
  };

  const renderSearchInput = () => (
    <input
      ref={searchRef}
      id={id}
      type="text"
      className={view.searchClassName}
      disabled={view.isDisabled}
      placeholder={defaultPlaceholder}
      value={
        // multi-search открыт → только query; search закрыт → label выбранной опции.
        open || isMulti ? query : (singleSelected?.label ?? '')
      }
      role="combobox"
      aria-expanded={open}
      aria-controls={listboxId}
      aria-autocomplete="list"
      aria-activedescendant={activeOptionId}
      aria-invalid={hasError || undefined}
      aria-describedby={describedBy}
      onChange={(event) => {
        setSearchQuery(event.target.value);
        if (!open) {
          setOpen(true);
        }
      }}
      onFocus={() => setOpen(true)}
      onKeyDown={onTriggerKeyDown}
      onClick={(event) => {
        // stopPropagation: не всплывать к field; setOpen — reopen после Escape
        // (фокус уже в input → onFocus не сработает повторно).
        event.stopPropagation();
        setOpen(true);
      }}
    />
  );

  const renderFieldContent = () => {
    if (view.showChips) {
      return renderChipsOrPlaceholder();
    }

    if (view.showSearchInput) {
      return renderSearchInput();
    }

    if (singleSelected) {
      return <span className={view.valueClassName}>{singleSelected.label}</span>;
    }
    return <span className={view.placeholderClassName}>{defaultPlaceholder}</span>;
  };

  return (
    <div {...rest} ref={rootRef} className={view.rootClassName}>
      {label ? (
        <label
          className={view.labelClassName}
          id={`${id}-label`}
          htmlFor={view.showSearchInput ? id : undefined}
        >
          {label}
        </label>
      ) : null}

      {view.showSearchInput ? (
        // Hit-area для padding/иконки; клавиатура — у nested input[role=combobox].
        // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: mouse hit-area; keyboard на combobox input
        <div
          className={view.fieldClassName}
          onClick={() => {
            // Клик по полю/иконке (не по input — там stopPropagation) открывает listbox.
            if (!view.isDisabled) {
              setOpen(true);
              searchRef.current?.focus();
            }
          }}
        >
          {renderFieldContent()}
          {view.showSearchIcon ? (
            <span className={view.iconClassName} aria-hidden="true">
              <SearchIcon width={20} height={20} />
            </span>
          ) : null}
        </div>
      ) : (
        // Combobox-триггер: div + role по APG (внутри multi есть кнопки Chip).
        <div
          className={view.fieldClassName}
          id={id}
          role="combobox"
          tabIndex={view.isDisabled ? -1 : 0}
          aria-labelledby={label ? `${id}-label` : undefined}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          aria-disabled={view.isDisabled || undefined}
          onClick={() => {
            if (!view.isDisabled) {
              setOpen(!open);
            }
          }}
          onKeyDown={onTriggerKeyDown}
        >
          {renderFieldContent()}
          {view.showChevron ? (
            <span className={view.iconClassName} aria-hidden="true">
              <ArrowIcon width={24} height={24} />
            </span>
          ) : view.showSearchIcon ? (
            <span className={view.iconClassName} aria-hidden="true">
              <SearchIcon width={20} height={20} />
            </span>
          ) : null}
        </div>
      )}

      {open ? (
        <div
          id={listboxId}
          className={view.dropdownClassName}
          role="listbox"
          aria-multiselectable={isMulti || undefined}
        >
          {filteredOptions.length === 0 ? (
            // role=status: анонс пустого результата для screen reader (listbox без option).
            <div className={view.emptyClassName} role="status">
              {emptyText}
            </div>
          ) : (
            filteredOptions.map((option, index) => {
              const selected = isSelectOptionSelected(variant, value, option.value);
              const isActive = index === activeIndex;
              return (
                // Опции listbox с aria-activedescendant: фокус на combobox, option tabIndex=-1.
                <div
                  key={option.value}
                  id={`${id}-option-${option.value}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={selected}
                  aria-disabled={option.disabled || undefined}
                  className={[
                    view.optionClassName,
                    isActive ? view.optionActiveClassName : null,
                    option.disabled ? view.optionDisabledClassName : null,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={(event) => {
                    event.stopPropagation();
                    selectOption(option.value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      selectOption(option.value);
                    }
                  }}
                >
                  {isMulti ? (
                    <Checkbox
                      label={option.label}
                      checked={selected}
                      disabled={option.disabled || view.isDisabled}
                      presentation
                    />
                  ) : (
                    option.label
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : null}

      {hasError ? (
        <p id={errorId} className={view.errorClassName} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

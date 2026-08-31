import { ArrowIcon, SearchIcon } from '@ambt-app/icons/react';
import {
  type CSSProperties,
  type FC,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  findSelectOption,
  getDisplayedSelectOptions,
  getSelectedSelectOptions,
  isSelectMultiVariant,
  isSelectOptionSelected,
  isSelectSearchVariant,
  measureSelectDropdown,
  normalizeSelectValue,
  raiseSelectDropdown,
  resolveSelectDropdownTarget,
  resolveSelectView,
  type SelectDropdownPlan,
  scrollActiveOptionIntoView,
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
  const fieldRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  /** Просьба довести активный пункт до видимой зоны на ближайшем рендере. */
  const scrollActiveRef = useRef(false);
  /** Состояние прошлой синхронизации: по нему видно, что именно изменилось. */
  const syncedOpenRef = useRef(false);
  const syncedQueryRef = useRef('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<SelectDropdownPlan | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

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
      const target = event.target as Node;
      // Панель уехала порталом и корнем больше не накрывается — проверяем обе.
      if (!rootRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    // Скролл страницы уводит поле из-под панели: та посчитана по координатам
    // вьюпорта и вслед за полем не поедет. Прототип в этом месте закрывает —
    // закрываем и мы. Прокрутка внутри самой панели наверх не всплывает.
    const onScroll = (event: Event) => {
      if (dropdownRef.current?.contains(event.target as Node)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  // Цель портала берётся от поля и только на открытии. Эффект стоит ПЕРВЫМ:
  // пока цели нет, панели в документе нет тоже, и мерить ниже было бы нечего.
  // Оба эффекта layout-овые, поэтому лишний проход рендера успевает пройти до
  // кадра — мигания панель не даёт.
  useLayoutEffect(() => {
    setPortalTarget(open ? resolveSelectDropdownTarget(fieldRef.current) : null);
  }, [open]);

  // Координаты панели: замер сразу после вставки в документ и на ресайзе.
  // useLayoutEffect, а не useEffect, — иначе кадр между вставкой и замером
  // успел бы показать панель в левом верхнем углу.
  // biome-ignore lint/correctness/useExhaustiveDependencies: filteredOptions в теле не читается, но меняет высоту панели — от него зависит сам факт перезамера
  useLayoutEffect(() => {
    if (!open || !portalTarget) {
      setPlan(null);
      return;
    }
    // В верхний слой — до замера: попадание туда снимает обрезку чужими
    // контекстами, а размеры панели от этого не меняются.
    raiseSelectDropdown(dropdownRef.current);
    const measure = () => {
      const field = fieldRef.current;
      const list = dropdownRef.current;
      if (field && list) {
        setPlan(measureSelectDropdown(field, list));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, portalTarget, filteredOptions]);

  useEffect(() => {
    if (open && view.showSearchInput) {
      // preventScroll обязателен: фокус на поле вне видимой области доскроллил бы
      // до него страницу, а слушатель скролла выше уже висит и закрыл бы список
      // тем же жестом, которым его открыли (например, при defaultOpen ниже сгиба).
      searchRef.current?.focus({ preventScroll: true });
    }
  }, [open, view.showSearchInput]);

  useEffect(() => {
    if (!open) {
      syncedOpenRef.current = false;
      return;
    }
    const selectedIdx = filteredOptions.findIndex((option) =>
      isSelectOptionSelected(variant, value, option.value),
    );
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : filteredOptions.length > 0 ? 0 : -1);
    // Прокрутку просим только на открытии и смене строки поиска: там пункт
    // может лежать далеко внизу, а панель всегда открывается в начале списка.
    // На смене value просить нельзя — в multi выбор не закрывает панель,
    // activeIndex уезжает на первый выбранный, и список прыгал бы к нему
    // из-под курсора, подставляя под следующий клик чужой пункт.
    //
    // Сравнение по строке, а не по идентичности `filteredOptions`: потребитель
    // вправе передавать инлайновый массив `options`, и тогда каждый рендер
    // родителя выглядел бы как смена фильтра — тот самый прыжок в multi.
    if (
      (!syncedOpenRef.current || syncedQueryRef.current !== query) &&
      filteredOptions.length > 0
    ) {
      scrollActiveRef.current = true;
    }
    syncedOpenRef.current = true;
    syncedQueryRef.current = query;
  }, [open, filteredOptions, query, variant, value]);

  /**
   * Довести активный пункт до видимой зоны. Через флаг, а не по одному только
   * activeIndex: наведение мышью тоже меняет индекс, а прыжок списка под
   * неподвижным курсором раздражает — при наведении пункт и так виден.
   *
   * Зависимости обязательны и обе. `plan` — потому что до замера у панели нет
   * max-height, список не ограничен, и «пункт уже виден» верно для любого
   * пункта. `activeIndex` — потому что setActiveIndex из соседнего эффекта
   * коммитится следующим рендером: без него эффект успевал бы отработать по
   * прежнему активному пункту и снять флаг (смена фильтра).
   */
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeIndex в теле не читается, но именно он отмечает коммит нужного рендера — без него эффект срабатывает по прежнему активному пункту
  useEffect(() => {
    if (!open || !plan || !scrollActiveRef.current) {
      return;
    }
    // Флаг снимаем только когда пункт нашёлся: класс активного появляется тем
    // же рендером, который коммитит индекс, и в промежуток попасть можно.
    if (scrollActiveOptionIntoView(dropdownRef.current)) {
      scrollActiveRef.current = false;
    }
  }, [open, plan, activeIndex]);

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
          scrollActiveRef.current = true;
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          moveActive(-1);
          scrollActiveRef.current = true;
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
      return (
        <>
          {singleSelected.swatch ? (
            <span
              className={view.swatchClassName}
              style={{ background: singleSelected.swatch }}
              aria-hidden="true"
            />
          ) : null}
          <span className={view.valueClassName}>{singleSelected.label}</span>
        </>
      );
    }
    return <span className={view.placeholderClassName}>{defaultPlaceholder}</span>;
  };

  // Пока панель не измерена, координат ещё нет: показывать её в углу нельзя.
  const dropdownStyle: CSSProperties = plan
    ? {
        left: `${plan.left}px`,
        top: `${plan.top}px`,
        width: `${plan.width}px`,
        maxHeight: `${plan.maxHeight}px`,
      }
    : { visibility: 'hidden' };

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
          ref={fieldRef}
          className={view.fieldClassName}
          onClick={() => {
            // Клик по полю/иконке (не по input — там stopPropagation) открывает listbox.
            if (!view.isDisabled) {
              setOpen(true);
              searchRef.current?.focus({ preventScroll: true });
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
          ref={fieldRef}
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

      {open && portalTarget
        ? createPortal(
            // Панель и listbox — разные узлы. Прокрутка живёт на внутреннем
            // списке: скроллбар самой панели не подчиняется её радиусу и торчит
            // за скруглённый угол. Роль остаётся на прокручиваемом узле, чтобы
            // listbox по-прежнему владел пунктами напрямую.
            <div ref={dropdownRef} className={view.dropdownClassName} style={dropdownStyle}>
              <div
                id={listboxId}
                className={view.listClassName}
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
                          selected && !isMulti ? view.optionSelectedClassName : null,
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
                        {option.swatch ? (
                          <span
                            className={view.swatchClassName}
                            style={{ background: option.swatch }}
                            aria-hidden="true"
                          />
                        ) : null}
                        {isMulti ? (
                          // У multi выбор показывает Checkbox — метка `●` была бы вторым
                          // индикатором того же самого; пояснение под подписью остаётся.
                          <span className={view.optionTextClassName}>
                            <Checkbox
                              label={option.label}
                              checked={selected}
                              disabled={option.disabled || view.isDisabled}
                              presentation
                            />
                            {option.hint ? (
                              <span className={view.optionHintClassName}>{option.hint}</span>
                            ) : null}
                          </span>
                        ) : (
                          <span className={view.optionTextClassName}>
                            <span className={view.optionLabelClassName}>{option.label}</span>
                            {option.hint ? (
                              <span className={view.optionHintClassName}>{option.hint}</span>
                            ) : null}
                          </span>
                        )}
                        {view.showSelectedMark && selected ? (
                          <span className={view.optionMarkClassName} aria-hidden="true">
                            ●
                          </span>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>,
            portalTarget,
          )
        : null}

      {hasError ? (
        <p id={errorId} className={view.errorClassName} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

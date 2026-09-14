import { ArrowIcon } from '@ambt-app/icons/react';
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
  resolveOptionMark,
  resolveSelectActiveIndex,
  resolveSelectDropdownTarget,
  resolveSelectOptionLabelClassName,
  resolveSelectPropsWarnings,
  resolveSelectVariant,
  resolveSelectView,
  type SelectDropdownPlan,
  scrollActiveOptionIntoView,
  toggleSelectValue,
} from '../../core';
import { Avatar } from '../Avatar';
import type { SelectProps } from './model/types';
import { SelectMultiChips } from './SelectMultiChips';

export const Select: FC<SelectProps> = ({
  variant: variantProp = 'default',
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
  embedded = false,
  size = 'default',
  'aria-label': ariaLabel,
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

  // Встроенный список — всегда поиск: фильтр и клавиатура берутся от этого варианта.
  const variant = resolveSelectVariant(variantProp, embedded);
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
  // Встроенный открыт всегда: закрывает его контейнер, а сам он только сообщает.
  const open = embedded || (isOpenControlled ? Boolean(openProp) : uncontrolledOpen);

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
    embedded,
    size,
  });

  // Типы держат это и так, но потребитель на JS их не видит. process.env, а не
  // import.meta.env: как у Button, значение подставляет бандлер потребителя.
  useEffect(() => {
    if (typeof process === 'undefined' || process.env?.NODE_ENV === 'production') {
      return;
    }
    for (const warning of resolveSelectPropsWarnings({
      variant: variantProp,
      size,
      embedded,
      label,
      ariaLabel,
    })) {
      console.warn(warning);
    }
  }, [variantProp, size, embedded, label, ariaLabel]);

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

  /**
   * Дойдёт ли Esc до того, кто на него закроется.
   *
   * Встроенный список сам не прячется — закрытие только сообщается наружу, и
   * без `onOpenChange` не закрывает никого. Пометить такое нажатие
   * `preventDefault` нельзя: по договорённости кита (1674fde) пометка значит
   * «я обработал», и поповер-контейнер её пропускает
   * (`shouldPopoverTakeEscape`). Раз поповер модален и для клавиатуры, Esc в
   * нём — единственный выход, и отнимать его нажатием, которое ничего не
   * закрыло, значит запереть пользователя в панели.
   */
  const escapeReachesSomeone = !embedded || onOpenChange !== undefined;

  const setOpen = (next: boolean) => {
    if (view.isDisabled) {
      return;
    }
    if (embedded) {
      // Список на месте не прячется и строку не сбрасывает: закрытие только
      // сообщается наружу, а убирает список контейнер (прототип :2623, closeP).
      if (!next) {
        onOpenChange?.(false);
      }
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

  // Закрытие по outside/Escape/scroll только пока open. Встроенному списку
  // эти слушатели не положены: щелчок мимо, прокрутку и Esc на документе
  // обрабатывает контейнер. Иначе первый же оборот колеса над списком (скролл
  // в capture ловится и изнутри, а панели-исключения у встроенного нет) и
  // щелчок по отступу поповера закрывали бы его.
  // biome-ignore lint/correctness/useExhaustiveDependencies: setOpen замыкается на актуальный open/variant
  useEffect(() => {
    if (!open || embedded) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      // Панель уехала порталом и корнем больше не накрывается — проверяем обе.
      if (!rootRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    // Esc — в фазе capture и с preventDefault. Фокус может стоять не на поле, а
    // на пункте списка (после щелчка по пункту multi) или вовсе на body — тогда
    // обработчик поля молчит, и Esc доходил до документа необработанным. Шторка
    // слушает документ с монтирования, то есть раньше списка, и в bubble
    // закрылась бы тем же нажатием вместе с правкой. Capture успевает раньше
    // неё, а на preventDefault она смотрит (Drawer, коммит 1674fde).
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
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
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, embedded]);

  // Цель портала берётся от поля и только на открытии. Эффект стоит ПЕРВЫМ:
  // пока цели нет, панели в документе нет тоже, и мерить ниже было бы нечего.
  // Оба эффекта layout-овые, поэтому лишний проход рендера успевает пройти до
  // кадра — мигания панель не даёт. Встроенному портал не нужен: он на месте.
  useLayoutEffect(() => {
    setPortalTarget(open && !embedded ? resolveSelectDropdownTarget(fieldRef.current) : null);
  }, [open, embedded]);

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
        // Компактное поле уже любого пункта: его панель растёт до самого широкого.
        setPlan(measureSelectDropdown(field, list, { fitContent: view.isCompact }));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, portalTarget, filteredOptions, view.isCompact]);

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
    // Прокрутку просим только на открытии и смене строки поиска: там пункт
    // может лежать далеко внизу, а панель всегда открывается в начале списка.
    // На смене value просить нельзя — в multi выбор не закрывает панель,
    // activeIndex уезжает на первый выбранный, и список прыгал бы к нему
    // из-под курсора, подставляя под следующий клик чужой пункт.
    //
    // Сравнение по строке, а не по идентичности `filteredOptions`: потребитель
    // вправе передавать инлайновый массив `options`, и тогда каждый рендер
    // родителя выглядел бы как смена фильтра — тот самый прыжок в multi.
    const restart = !syncedOpenRef.current || syncedQueryRef.current !== query;
    setActiveIndex((current) =>
      resolveSelectActiveIndex({
        options: filteredOptions,
        variant,
        value,
        embedded,
        current,
        restart,
      }),
    );
    if (restart && filteredOptions.length > 0) {
      scrollActiveRef.current = true;
    }
    syncedOpenRef.current = true;
    syncedQueryRef.current = query;
  }, [open, filteredOptions, query, variant, value, embedded]);

  /**
   * Довести активный пункт до видимой зоны. Через флаг, а не по одному только
   * activeIndex: у отдельного селекта наведение мышью тоже меняет индекс, а
   * прыжок списка под неподвижным курсором раздражает — при наведении пункт и
   * так виден.
   *
   * Зависимости обязательны и обе. `plan` — потому что до замера у панели нет
   * max-height, список не ограничен, и «пункт уже виден» верно для любого
   * пункта. `activeIndex` — потому что setActiveIndex из соседнего эффекта
   * коммитится следующим рендером: без него эффект успевал бы отработать по
   * прежнему активному пункту и снять флаг (смена фильтра).
   *
   * Встроенному плана ждать незачем: предел высоты у его списка задан в стилях,
   * а прокручивается он внутри корня.
   */
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeIndex в теле не читается, но именно он отмечает коммит нужного рендера — без него эффект срабатывает по прежнему активному пункту
  useEffect(() => {
    if (!open || (!plan && !embedded) || !scrollActiveRef.current) {
      return;
    }
    // Флаг снимаем только когда пункт нашёлся: класс активного появляется тем
    // же рендером, который коммитит индекс, и в промежуток попасть можно.
    if (scrollActiveOptionIntoView(embedded ? rootRef.current : dropdownRef.current)) {
      scrollActiveRef.current = false;
    }
  }, [open, plan, activeIndex, embedded]);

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
        // Встроенный открыт всегда: Esc в строке поиска закрывает контейнер
        // (прототип :2695). preventDefault — чтобы шторка под поповером этот
        // Esc пропустила, но только когда закрывать и правда есть кому
        // (`escapeReachesSomeone`).
        if (open && escapeReachesSomeone) {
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
      // Со строкой поиска плейсхолдер уже стоит в ней — второго не нужно.
      return view.showSearchInput ? null : (
        <span className={view.placeholderClassName}>{defaultPlaceholder}</span>
      );
    }
    return (
      <SelectMultiChips
        options={selectedOptions}
        disabled={view.isDisabled}
        chipsClassName={view.chipsClassName}
        chipsMeasureClassName={view.chipsMeasureClassName}
        chipsOverflowClassName={view.chipsOverflowClassName}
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
      // Плейсхолдер гасят только чипы: у одиночного search выбранное значение
      // уезжает из поля вместе с открытием панели, и без подсказки оно пустое.
      placeholder={view.showChips && selectedOptions.length > 0 ? '' : defaultPlaceholder}
      value={
        // multi-search открыт → только query; search закрыт → label выбранной опции.
        open || isMulti ? query : (singleSelected?.label ?? '')
      }
      role="combobox"
      // Встроенному подпись не рисуется, но и не теряется: без aria-label она
      // становится именем строки поиска.
      aria-label={ariaLabel ?? (embedded ? label : undefined)}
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
    // Чипы остаются в поле и с открытой панелью: строка поиска приезжает к ним,
    // а не вместо них.
    if (view.showChips) {
      return (
        <>
          {renderChipsOrPlaceholder()}
          {view.showSearchInput ? renderSearchInput() : null}
        </>
      );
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

  // Каретка компактного поля — текстовый глиф (прототип :1091), у остальных — иконка.
  const chevron = view.showChevron ? (
    <span className={view.iconClassName} aria-hidden="true">
      {view.chevronGlyph ?? <ArrowIcon width={24} height={24} />}
    </span>
  ) : null;

  // Один и тот же listbox: в панели портала у отдельного селекта и на месте у
  // встроенного.
  const listbox = (
    <div
      id={listboxId}
      className={view.listClassName}
      role="listbox"
      aria-multiselectable={isMulti || undefined}
      // Фокус остаётся на combobox: щелчок по пункту (или по «пусто») иначе
      // уводил его на div пункта или на body — и набор, стрелки, Enter и Esc
      // переставали доходить до списка. Сам click отменой mousedown не гасится.
      onMouseDown={(event) => event.preventDefault()}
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
          const mark = resolveOptionMark(selected, isMulti, embedded);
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
                selected ? view.optionSelectedClassName : null,
                option.disabled ? view.optionDisabledClassName : null,
              ]
                .filter(Boolean)
                .join(' ')}
              // У встроенного мышь даёт только :hover (--s2, прототип :1151), а
              // рамка --accT остаётся у пункта клавиатуры: иначе она ездила бы
              // за курсором, и наведение от клавиатуры было бы не отличить.
              onMouseEnter={embedded ? undefined : () => setActiveIndex(index)}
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
              {/* Инициалы дублируют подпись — скринридеру хватает её. Плашка 20
                  (9px) — Avatar кита (прототип :1152, :492). */}
              {option.initials ? (
                <Avatar size={20} aria-hidden="true">
                  {option.initials}
                </Avatar>
              ) : null}
              {option.swatch ? (
                <span
                  className={view.swatchClassName}
                  style={{ background: option.swatch }}
                  aria-hidden="true"
                />
              ) : null}
              <span className={view.optionTextClassName}>
                <span className={resolveSelectOptionLabelClassName(option)}>{option.label}</span>
                {option.hint ? (
                  <span className={view.optionHintClassName}>{option.hint}</span>
                ) : null}
              </span>
              {option.meta ? <span className={view.optionMetaClassName}>{option.meta}</span> : null}
              {/* Индикатор один и справа: у множественного выбора полый
                  кружок означает «не выбрано», заполненный — «выбрано».
                  Состояние для скринридера несёт `aria-selected`. */}
              {mark ? (
                <span className={view.optionMarkClassName} aria-hidden="true">
                  {mark}
                </span>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );

  const errorMessage = hasError ? (
    <p id={errorId} className={view.errorClassName} role="alert">
      {error}
    </p>
  ) : null;

  if (view.isEmbedded) {
    // Только строка поиска и список, прямо на месте: поверхность, позицию и
    // закрытие даёт контейнер (прототип :1146–1157).
    return (
      <div {...rest} ref={rootRef} className={view.rootClassName}>
        {renderSearchInput()}
        {listbox}
        {errorMessage}
      </div>
    );
  }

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
          {chevron}
        </div>
      ) : (
        // Combobox-триггер: div + role по APG (внутри multi есть кнопки Chip).
        <div
          ref={fieldRef}
          className={view.fieldClassName}
          id={id}
          role="combobox"
          tabIndex={view.isDisabled ? -1 : 0}
          aria-label={ariaLabel}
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
          {chevron}
        </div>
      )}

      {open && portalTarget
        ? createPortal(
            // Панель и listbox — разные узлы. Прокрутка живёт на внутреннем
            // списке: скроллбар самой панели не подчиняется её радиусу и торчит
            // за скруглённый угол. Роль остаётся на прокручиваемом узле, чтобы
            // listbox по-прежнему владел пунктами напрямую.
            <div ref={dropdownRef} className={view.dropdownClassName} style={dropdownStyle}>
              {listbox}
            </div>,
            portalTarget,
          )
        : null}

      {errorMessage}
    </div>
  );
};

import { ArrowIcon } from '@ambt-app/icons/react';
import {
  type CSSProperties,
  type FC,
  Fragment,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type SyntheticEvent,
  useContext,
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
  hasContent,
  hideUnselectableSelectOptions,
  isSelectMultiVariant,
  isSelectOptionSelected,
  isSelectSearchVariant,
  measureSelectDropdown,
  normalizeSelectValue,
  raiseSelectDropdown,
  resolveActionSheetView,
  resolveOptionMark,
  resolveSelectActiveIndex,
  resolveSelectDropdownTarget,
  resolveSelectionSlotView,
  resolveSelectOptionHintClassName,
  resolveSelectOptionLabelClassName,
  resolveSelectPropsWarnings,
  resolveSelectVariant,
  resolveSelectView,
  resolveSheetHandleView,
  resolveSheetTitle,
  type SelectDropdownPlan,
  SHEET_EXIT_GLYPH,
  scrollActiveOptionIntoView,
  toggleSelectValue,
  trackSheetKeyboardInset,
} from '../../core';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { PopoverPresentationContext } from '../Popover/lib/PopoverPresentationContext';
import { useSheetControl } from '../shared/useSheetControl';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import type { SelectOption, SelectProps } from './model/types';
import { SelectMultiChips } from './SelectMultiChips';

export const Select: FC<SelectProps> = ({
  variant: variantProp = 'default',
  options,
  value: valueProp,
  defaultValue,
  onChange,
  label,
  sheetTitle: sheetTitleProp,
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
  searchable = true,
  size = 'default',
  presentation = 'auto',
  dropdownAlign = 'start',
  dropdownWidth = 'field',
  closeLabel = 'Close',
  expandLabel = 'Expand',
  collapseLabel = 'Collapse',
  optionStyle = 'default',
  renderOptionIcon,
  renderValueIcon,
  renderOptionBadge,
  footer,
  'aria-label': ariaLabel,
  className,
  id: idProp,
  ...rest
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const listboxId = `${id}-listbox`;
  const errorId = `${id}-error`;
  const sheetTitleId = `${id}-sheet-title`;
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  /** Просьба довести активный пункт до видимой зоны на ближайшем рендере. */
  const scrollActiveRef = useRef(false);
  /** Состояние прошлой синхронизации: по нему видно, что именно изменилось. */
  const syncedOpenRef = useRef(false);
  const syncedQueryRef = useRef('');
  /** Выдача прошлой синхронизации: по ней номер активного пункта переводится в значение. */
  const syncedOptionsRef = useRef<SelectOption[]>([]);
  /** Строки пикера были в листе на прошлой синхронизации. */
  const syncedPickerSheetRef = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);
  /** Список, который держит фокус сам: встроенный без строки поиска. */
  const listRef = useRef<HTMLDivElement>(null);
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
  /**
   * Просьба довести активный пункт до видимой зоны — счётчиком в состоянии, а
   * не одним флагом в ссылке: смена строки поиска может оставить индекс
   * прежним (первый пункт выдачи), и у листа нет плана, смена которого
   * перезапустила бы эффект прокрутки. Счётчик коммитится тем же рендером, что
   * и новый индекс, — эффект не успеет сработать по прежнему.
   */
  const [scrollRequest, setScrollRequest] = useState(0);
  /**
   * Список ведут с клавиатуры — открыли клавишей, ходят стрелками или набирают
   * запрос — до закрытия. Открытие пальцем или мышью признак не ставит. По нему
   * лист на тач-устройстве показывает рамку активного пункта: `hover: none`
   * говорит о пальце, но не о том, что клавиатуры нет (планшет с клавиатурой).
   */
  const [keyboardNavigation, setKeyboardNavigation] = useState(false);

  // Встроенному вид не нужен: лист ему даёт контейнер, и ширину окна он не слушает.
  const resolvedPresentation = useSheetPresentation(embedded ? 'panel' : presentation);
  /** Вид поповера вокруг встроенного списка: лист меняет строки пикера (K-17). */
  const container = useContext(PopoverPresentationContext);

  // Положение листа, ручка и смахивание (L3-15, L3-24g). Открытый лист не
  // сжимается — держит достигнутую высоту, и строка поиска не едет вниз, пока
  // сужается выдача. Снимается на закрытии и на смене вида: слой листа уходит из
  // документа вместе с удержанием. Смахнутый лист закрывается, как нажатием на
  // затемнение.
  const detent = useSheetControl({
    active: open && portalTarget !== null && !embedded && resolvedPresentation === 'sheet',
    layerRef: dropdownRef,
    hold: true,
    onDismiss: () => setOpen(false),
  });

  const hasError = Boolean(error);
  const view = resolveSelectView({
    variant,
    disabled,
    hasError,
    open,
    className,
    embedded,
    searchable,
    size,
    presentation: resolvedPresentation,
    keyboardNavigation,
    optionStyle,
    container,
    detent,
  });
  /**
   * Свежий вид для документных слушателей: они вешаются на время открытия, а
   * смена ширины при открытом списке меняет вид, не закрывая его.
   */
  const sheetRef = useRef(view.isSheet);
  sheetRef.current = view.isSheet;
  /** Строка поиска — в поле или в листе. Фокус на открытии уходит в неё. */
  const hasSearchInput = view.showSearchInput || view.showSheetSearch;
  /**
   * Фокус держит сам список (`searchable: false`), и он не выключен: выключенный
   * список, как выключенная строка поиска, вне обхода Tab и без автофокуса.
   */
  const listTakesFocus = view.isListFocusable && !view.isDisabled;
  /**
   * Заголовок листа: свой (`sheetTitle`), иначе подпись поля, иначе его имя.
   * Свой заголовок, отличный от имени, список не подписывает — тогда имя несёт
   * `aria-label` списка.
   */
  const sheetTitle = resolveSheetTitle(sheetTitleProp, label ?? ariaLabel);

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
      searchable,
      label,
      ariaLabel,
    })) {
      console.warn(warning);
    }
  }, [variantProp, size, embedded, searchable, label, ariaLabel]);

  const defaultPlaceholder = placeholder ?? (isSearch ? 'Search...' : 'Select an option');

  // Строки пикера в листе невыбираемых пунктов не выводят (K-17) — отбрасываем
  // их здесь, до клавиатуры и пустого состояния.
  const filteredOptions = useMemo(
    () =>
      hideUnselectableSelectOptions(
        getDisplayedSelectOptions(options, query, {
          variant,
          filterOptions,
          externalSearch,
        }),
        view.isPickerSheet,
      ),
    [options, query, variant, filterOptions, externalSearch, view.isPickerSheet],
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
    // Выключенное поле не открывается, но закрыться ему не мешаем: лист,
    // открытый до выключения (multi, сохранение на каждый выбор), иначе нечем
    // было бы закрыть — затемнение перекрывает экран, а Esc на таче нет.
    if (next && view.isDisabled) {
      return;
    }
    // Лист уходит из документа вместе с фокусом, если тот был в нём (строка
    // поиска, затемнение под пальцем), и фокус упал бы в `body`. Возвращаем его
    // на поле ДО снятия листа, пока поле ещё можно найти: так следующий Tab идёт
    // от поля, а не от конца документа. `preventScroll` — фокус не должен
    // двигать страницу под закрывающимся листом.
    if (
      !next &&
      sheetRef.current &&
      dropdownRef.current?.contains(document.activeElement) &&
      fieldRef.current
    ) {
      fieldRef.current.focus({ preventScroll: true });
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
    // закрываем и мы. Прокрутка внутри самой панели наверх не всплывает. Лист
    // от поля не зависит и прокруткой не закрывается — как лист меню: подъём
    // экранной клавиатуры на iOS прокручивает страницу, и лист с поиском
    // закрылся бы тем же касанием, которым в поиск поставили курсор.
    const onScroll = (event: Event) => {
      if (sheetRef.current || dropdownRef.current?.contains(event.target as Node)) {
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

  /**
   * Фокус на поле, когда лист ушёл, кем бы он ни был закрыт: управляемый `open`
   * родитель снимает и сам (сброс формы, таймер), мимо `setOpen`. Лист уходит из
   * документа в фазе мутаций, раньше этой очистки, и фокус, стоявший в нём
   * (строка поиска), к её запуску уже в `body` — поэтому проверка и на `body`.
   * Фокус, который ушёл куда-то сам (окно, открытое выбором), не трогаем.
   */
  useLayoutEffect(() => {
    if (!open || !view.isSheet) {
      return;
    }
    return () => {
      const active = document.activeElement;
      const lost =
        active === null || active === document.body || dropdownRef.current?.contains(active);
      if (lost && fieldRef.current?.isConnected) {
        fieldRef.current.focus({ preventScroll: true });
      }
    };
  }, [open, view.isSheet]);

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
    // контекстами, а размеры панели от этого не меняются. У листа поднимается
    // слой целиком: затемнение обязано лечь поверх страницы.
    raiseSelectDropdown(dropdownRef.current);
    if (view.isSheet) {
      // Лист поле не мерит: он прижат к низу экрана. Зато держится над
      // экранной клавиатурой — у поисковых вариантов в нём строка ввода.
      setPlan(null);
      return trackSheetKeyboardInset(dropdownRef.current);
    }
    const measure = () => {
      const field = fieldRef.current;
      const list = dropdownRef.current;
      if (field && list) {
        // Компактное поле уже любого пункта: его панель растёт до самого широкого.
        setPlan(
          measureSelectDropdown(field, list, {
            fitContent: view.isCompact,
            width: dropdownWidth,
            align: dropdownAlign,
          }),
        );
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [
    open,
    portalTarget,
    filteredOptions,
    view.isCompact,
    view.isSheet,
    dropdownWidth,
    dropdownAlign,
  ]);

  // Смена вида при открытом списке переносит строку поиска между полем и
  // листом — это новый узел, и фокус ставится в него заново. Строка листа
  // появляется в документе только с целью портала (она ставится проходом
  // позже открытия), поэтому цель — тоже в зависимостях: без неё эффект
  // отрабатывал бы, пока узла ещё нет, и фокус оставался на поле под
  // затемнением.
  // biome-ignore lint/correctness/useExhaustiveDependencies: view.isSheet и portalTarget в теле не читаются, но меняют узел строки поиска под ref
  useEffect(() => {
    if (open && hasSearchInput) {
      // preventScroll обязателен: фокус на поле вне видимой области доскроллил бы
      // до него страницу, а слушатель скролла выше уже висит и закрыл бы список
      // тем же жестом, которым его открыли (например, при defaultOpen ниже сгиба).
      searchRef.current?.focus({ preventScroll: true });
    }
  }, [open, hasSearchInput, view.isSheet, portalTarget]);

  // Без строки поиска фокус при монтировании получает сам список — как строка
  // поиска у встроенного: стрелки и Enter должны работать сразу, без Tab.
  useEffect(() => {
    if (open && listTakesFocus) {
      listRef.current?.focus({ preventScroll: true });
    }
  }, [open, listTakesFocus]);

  useEffect(() => {
    if (!open) {
      syncedOpenRef.current = false;
      // Признак клавиатуры живёт до закрытия — любого, и родителем через
      // управляемый `open` тоже: иначе следующее открытие пальцем показало бы
      // рамку пункта, которого никто не вёл.
      setKeyboardNavigation(false);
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
    // Смена панель / лист у строк пикера пересобирает список тем же запросом:
    // активный пункт остаётся тем же, но встаёт на другое место.
    const sheetFlipped = syncedPickerSheetRef.current !== view.isPickerSheet;
    const previous = syncedOptionsRef.current;
    setActiveIndex((current) =>
      resolveSelectActiveIndex({
        options: filteredOptions,
        variant,
        value,
        embedded,
        searchable,
        current,
        currentValue: previous[current]?.value,
        restart,
      }),
    );
    if ((restart || sheetFlipped) && filteredOptions.length > 0) {
      scrollActiveRef.current = true;
      setScrollRequest((count) => count + 1);
    }
    syncedOpenRef.current = true;
    syncedQueryRef.current = query;
    syncedOptionsRef.current = filteredOptions;
    syncedPickerSheetRef.current = view.isPickerSheet;
  }, [open, filteredOptions, query, variant, value, embedded, searchable, view.isPickerSheet]);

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
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeIndex и scrollRequest в теле не читаются, но именно они отмечают коммит нужного рендера — без них эффект срабатывает по прежнему активному пункту или не срабатывает вовсе, когда индекс после смены строки остался тем же
  useEffect(() => {
    // Листу плана не ждать: координат у него нет, а список виден сразу.
    if (!open || (!plan && !embedded && !view.isSheet) || !scrollActiveRef.current) {
      return;
    }
    // Флаг снимаем только когда пункт нашёлся: класс активного появляется тем
    // же рендером, который коммитит индекс, и в промежуток попасть можно.
    if (scrollActiveOptionIntoView(embedded ? rootRef.current : dropdownRef.current)) {
      scrollActiveRef.current = false;
    }
  }, [open, plan, activeIndex, scrollRequest, embedded, view.isSheet]);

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
        setKeyboardNavigation(true);
        if (!open) {
          setOpen(true);
        } else {
          moveActive(1);
          scrollActiveRef.current = true;
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        setKeyboardNavigation(true);
        if (!open) {
          setOpen(true);
        } else {
          moveActive(-1);
          scrollActiveRef.current = true;
        }
        break;
      case 'Enter':
      case ' ':
        // В строке поиска (в поле или в листе) пробел — символ ввода, не выбор
        // опции. Поле-кнопка листа поисковых вариантов строки не держит, и
        // пробел на нём открывает список.
        if (event.key === ' ' && event.currentTarget.tagName === 'INPUT') {
          break;
        }
        event.preventDefault();
        if (!open) {
          // Открыли с клавиатуры — следующий Enter выберет активный пункт, и
          // рамка на нём нужна уже сейчас, а не после первой стрелки.
          setKeyboardNavigation(true);
          setOpen(true);
        } else if (activeIndex >= 0 && filteredOptions[activeIndex]) {
          selectOption(filteredOptions[activeIndex].value);
        }
        break;
      case 'Tab':
        // Лист закрывается с уходом фокуса: затемнение во весь экран осталось
        // бы над страницей, а фокус — на элементе под ним, невидимом и
        // недоступном пальцу. У панели скрима нет, и уход фокуса ей безвреден.
        // Без `preventDefault`: Tab идёт своим порядком. Из строки поиска
        // листа фокус сначала вернётся на поле (`setOpen`), и следующий
        // элемент считается от поля, как у панели.
        if (open && view.isSheet) {
          setOpen(false);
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
      // В листе `id` остаётся у поля-кнопки: подпись и тесты потребителя ищут
      // combobox поля по нему.
      id={view.showSheetSearch ? `${id}-search` : id}
      type="text"
      className={view.searchClassName}
      disabled={view.isDisabled}
      // Плейсхолдер гасят только чипы рядом: у одиночного search выбранное
      // значение уезжает из поля вместе с открытием панели, и без подсказки оно
      // пустое. В листе чипов рядом со строкой нет — они остались в поле.
      placeholder={
        view.showChips && !view.isSheet && selectedOptions.length > 0 ? '' : defaultPlaceholder
      }
      value={
        // multi-search открыт → только query; search закрыт → label выбранной опции.
        open || isMulti ? query : (singleSelected?.label ?? '')
      }
      role="combobox"
      // Встроенному подпись не рисуется, но и не теряется: без aria-label она
      // становится именем строки поиска. В листе подпись над полем осталась
      // под затемнением, и строке листа нужно своё имя — то же.
      aria-label={ariaLabel ?? (embedded || view.showSheetSearch ? label : undefined)}
      aria-expanded={open}
      aria-controls={listboxId}
      aria-autocomplete="list"
      aria-activedescendant={activeOptionId}
      aria-invalid={hasError || undefined}
      aria-describedby={describedBy}
      onChange={(event) => {
        // Набор в строке поиска — клавиатура, в том числе экранная: Enter
        // выберет первый пункт выдачи, и рамка показывает, какой именно.
        setKeyboardNavigation(true);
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
      const valueIcon = renderValueIcon?.(singleSelected);
      return (
        <>
          {/* Значок выбранного перед подписью (TW-13.36): рисунок, имя полю даёт
              подпись — иначе диктор прочёл бы уровень дважды. */}
          {hasContent(valueIcon) ? (
            <span className={view.valueIconClassName} aria-hidden="true">
              {valueIcon}
            </span>
          ) : null}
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
      ref={view.isListFocusable ? listRef : undefined}
      id={listboxId}
      className={view.listClassName}
      role="listbox"
      // В листе у списка есть видимый заголовок — подпись поля.
      aria-labelledby={view.isSheet && sheetTitle.namesSheet ? sheetTitleId : undefined}
      // Без строки поиска имя и активный пункт несёт сам список: фокус на нём.
      // В листе без подписывающего заголовка (свой `sheetTitle` или `false`) —
      // тоже: иначе список остался бы без имени.
      aria-label={
        view.isListFocusable || (view.isSheet && !sheetTitle.namesSheet)
          ? (ariaLabel ?? label)
          : undefined
      }
      aria-activedescendant={view.isListFocusable ? activeOptionId : undefined}
      aria-disabled={(view.isListFocusable && view.isDisabled) || undefined}
      tabIndex={listTakesFocus ? 0 : undefined}
      onKeyDown={listTakesFocus ? onTriggerKeyDown : undefined}
      aria-multiselectable={isMulti || undefined}
      // Фокус остаётся на combobox: щелчок по пункту (или по «пусто») иначе
      // уводил его на div пункта или на body — и набор, стрелки, Enter и Esc
      // переставали доходить до списка. Сам click отменой mousedown не гасится.
      // Без строки поиска фокус держит сам список — щелчок ставит его на список:
      // в поповере фокус до того мог стоять на панели, и стрелки до списка не
      // доходили бы.
      onMouseDown={(event) => {
        event.preventDefault();
        if (listTakesFocus) {
          listRef.current?.focus({ preventScroll: true });
        }
      }}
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
          const mark = resolveOptionMark(selected, isMulti, embedded, view.isPicker);
          // Строка пикера: точка выбранного слева и иконка потребителя (K-17).
          const selection = view.isPicker ? resolveSelectionSlotView(selected) : null;
          const optionId = `${id}-option-${option.value}`;
          const icon = view.isPicker ? renderOptionIcon?.(option) : undefined;
          const row = (
            // Опции listbox с aria-activedescendant: фокус на combobox, option tabIndex=-1.
            <div
              key={option.value}
              id={optionId}
              role="option"
              tabIndex={-1}
              aria-selected={selected}
              aria-disabled={option.disabled || undefined}
              // Пояснение строки пикера — описание пункта, а не часть имени: и в
              // панели, и в листе (NF-02.10) оно видно второй строкой, а имя
              // пункта — только подпись. Ссылкой на узел пояснения, а не
              // `aria-description`: тот поддержан не везде, а прямо указанный узел
              // описание берёт и скрытым (`aria-hidden`) — тот же приём, что у
              // `PopupItem`.
              aria-describedby={view.isPicker && option.hint ? `${optionId}-hint` : undefined}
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
              // за курсором, и наведение от клавиатуры было бы не отличить. В
              // листе наведение пункт не активирует тоже: тап на таче шлёт и
              // эмуляцию наведения, и тапнутый пункт multi оставался бы с
              // подложкой --s2 — «залипшая» подсветка, от которой лист
              // отказался (ADR-058).
              onMouseEnter={embedded || view.isSheet ? undefined : () => setActiveIndex(index)}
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
              {selection?.showSlot ? (
                <span className={selection.slotClassName} aria-hidden="true">
                  {selection.showDot ? <span className={selection.dotClassName} /> : null}
                </span>
              ) : null}
              {hasContent(icon) ? <span className={view.optionIconClassName}>{icon}</span> : null}
              {/* Инициалы дублируют подпись — скринридеру хватает её. Плашка 20
                  (9px) — Avatar кита (прототип :1152, :492). */}
              {option.initials || option.avatarSrc ? (
                <Avatar size={20} src={option.avatarSrc} aria-hidden="true">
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
                {(() => {
                  const label = (
                    <span className={resolveSelectOptionLabelClassName(option)}>
                      {view.isPicker && option.keyLabel ? (
                        <span className={view.optionKeyClassName}>
                          {option.keyLabel}
                          <span className={view.optionKeyGapClassName}> </span>
                        </span>
                      ) : null}
                      {option.label}
                    </span>
                  );
                  // Бейдж «Гость» сразу за подписью (NF-33.4); без него разметка прежняя.
                  return option.badge ? (
                    <span className={view.optionLineClassName}>
                      {label}
                      <Badge status="neutral">{option.badge}</Badge>
                    </span>
                  ) : (
                    label
                  );
                })()}
                {option.hint ? (
                  <span
                    id={view.isPicker ? `${optionId}-hint` : undefined}
                    className={resolveSelectOptionHintClassName(option, view.isPicker)}
                    // У строки пикера пояснение — описание пункта (`aria-describedby`).
                    aria-hidden={view.isPicker || undefined}
                  >
                    {option.hint}
                  </span>
                ) : null}
              </span>
              {(() => {
                const badge = renderOptionBadge?.(option);
                return hasContent(badge) ? (
                  <span className={view.optionBadgeClassName}>{badge}</span>
                ) : null;
              })()}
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
          // Отбивка группы — узел без роли перед пунктом: в listbox владеть
          // можно только пунктами и группами.
          return view.isPicker && option.separatorBefore ? (
            <Fragment key={option.value}>
              <div className={view.optionSeparatorClassName} aria-hidden="true" />
              {row}
            </Fragment>
          ) : (
            row
          );
        })
      )}
    </div>
  );

  // Строка состояния строк пикера — под списком, вне его прокрутки.
  const footerNode =
    view.isPicker && footer ? (
      <p className={view.footerClassName} role="status">
        {footer}
      </p>
    ) : null;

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
        {view.showSearchInput ? renderSearchInput() : null}
        {listbox}
        {footerNode}
        {errorMessage}
      </div>
    );
  }

  /**
   * Нажатие в листе дальше слоя не идёт. Слой уехал порталом, но синтетические
   * события React всплывают по дереву компонентов: без остановки щелчок по
   * затемнению (или по заголовку листа) доходил бы до `onClick` строки или
   * карточки, в которой стоит поле, а `pointerdown` — до перетаскивания. У
   * панели такого не было: щелчок мимо неё попадал в страницу под курсором.
   * Тот же приём у перехватчика `Popover` (`swallowLayerPress`).
   */
  const swallowSheetPress = (event: SyntheticEvent<HTMLDivElement>): void => {
    event.stopPropagation();
  };

  /**
   * Нажатие в листе не уводит фокус — кроме строки поиска, где оно ставит
   * каретку. Ручка, заголовок и поля листа не фокусируемы, и по умолчанию
   * нажатие на них роняло бы фокус в `body`: стрелки и Enter переставали бы
   * доходить до списка, а закрытие не нашло бы, откуда вернуть фокус на поле.
   * Прокрутку касанием и колесом отмена `mousedown` не трогает.
   */
  /**
   * Tab с ручки и выхода — как с поля и строки поиска: лист немодален и
   * закрывается уходом фокуса, иначе фокус ушёл бы под затемнение открытого
   * листа. Фокус вернётся на поле, и следующий элемент считается от него.
   */
  const onSheetControlKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const onSheetMouseDown = (event: ReactMouseEvent<HTMLDivElement>): void => {
    if (event.target !== searchRef.current) {
      event.preventDefault();
    }
    event.stopPropagation();
  };

  /**
   * Лист снизу на узком экране (ADR-058): слой во весь экран, затемнение и
   * поверхность `ActionSheet` — ручка, заголовок (подпись поля), строка поиска
   * поисковых вариантов и список. Немодальный, как панель: фокус у поля или у
   * строки поиска листа, клавиатура та же; закрывают выбор (кроме multi),
   * нажатие на затемнение и Esc. Прокрутка страницы лист не закрывает.
   *
   * Затемнение — узел без роли. Выход скринридеру на таче — скрытая кнопка с
   * подписью `closeLabel` после заголовка (K-09, ADR-061 решение 7): выбором
   * закрывается не всякий список (multi), а затемнения в дереве нет. Нажатие на
   * затемнение, как и на любое место листа, фокус с поля или строки поиска не
   * уводит (`onSheetMouseDown`).
   */
  const renderSheet = () => {
    const sheetView = resolveActionSheetView({ hasTitle: sheetTitle.text !== null });
    const handle = resolveSheetHandleView({ detent, expandLabel, collapseLabel });
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: обработчики только гасят всплытие и смену фокуса, своего действия у слоя нет; клавиатура у списка — на поле и строке поиска
      <div
        ref={dropdownRef}
        className={view.sheetLayerClassName}
        onPointerDown={swallowSheetPress}
        onPointerUp={swallowSheetPress}
        onMouseDown={onSheetMouseDown}
        onMouseUp={swallowSheetPress}
        onClick={swallowSheetPress}
      >
        <div
          className={view.sheetBackdropClassName}
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
        <div className={view.sheetSurfaceClassName}>
          <div className={sheetView.className}>
            {/* Ручка — кнопка положения (L3-24g): нажатие и протяжку ведёт ядро
                (`controlSheet`). Нажатие фокус с поля и строки поиска не уводит
                (`onSheetMouseDown`); Tab с неё закрывает лист, как с выхода. */}
            <button
              type="button"
              className={handle.className}
              aria-expanded={handle.expanded}
              aria-label={handle.label}
              onKeyDown={onSheetControlKeyDown}
            >
              <span className={handle.handleClassName} aria-hidden="true" />
            </button>
            {sheetView.showTitle ? (
              <p
                id={sheetTitle.namesSheet ? sheetTitleId : undefined}
                className={sheetView.titleClassName}
                aria-hidden={sheetTitle.namesSheet ? undefined : true}
              >
                {sheetTitle.text}
              </p>
            ) : null}
            {/* Подписанный выход (K-09): затемнение — узел без роли, и
                скринридеру на таче лист иначе закрыть нечем. Кнопка скрыта
                визуально, фокус и строку поиска не уводит (нажатие гасит
                `onSheetMouseDown`), а на закрытии фокус вернётся на поле. */}
            <button
              type="button"
              className={view.sheetExitClassName}
              aria-label={closeLabel}
              onClick={() => setOpen(false)}
              onKeyDown={onSheetControlKeyDown}
            >
              <span aria-hidden="true">{SHEET_EXIT_GLYPH}</span>
            </button>
            <div className={view.sheetContentClassName}>
              {view.showSheetSearch ? renderSearchInput() : null}
              {listbox}
              {footerNode}
            </div>
          </div>
        </div>
      </div>
    );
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
          // Строка поиска листа ведёт активный пункт сама, фокус — у неё.
          aria-activedescendant={view.showSheetSearch ? undefined : activeOptionId}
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
            view.isSheet ? (
              renderSheet()
            ) : (
              // Панель и listbox — разные узлы. Прокрутка живёт на внутреннем
              // списке: скроллбар самой панели не подчиняется её радиусу и
              // торчит за скруглённый угол. Роль остаётся на прокручиваемом
              // узле, чтобы listbox по-прежнему владел пунктами напрямую.
              <div ref={dropdownRef} className={view.dropdownClassName} style={dropdownStyle}>
                {listbox}
                {footerNode}
              </div>
            ),
            portalTarget,
          )
        : null}

      {errorMessage}
    </div>
  );
};

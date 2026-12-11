import { sheetClassNames } from '../shared/sheet';
import { resolveSheetDetentClassName } from '../shared/sheetSwipe';
import { selectClassNames } from './classNames';
import type {
  SelectActiveIndexInput,
  SelectDropdownPlan,
  SelectDropdownPlanInput,
  SelectOption,
  SelectOptionScrollInput,
  SelectOptionTone,
  SelectPropsCheckInput,
  SelectVariant,
  SelectView,
  SelectViewInput,
} from './model/types';

/** Multi и multi-search хранят массив значений и опции с Checkbox. */
export const isSelectMultiVariant = (variant: SelectVariant = 'default'): boolean =>
  variant === 'multi' || variant === 'multi-search';

/** Search и multi-search фильтруют опции по query. */
export const isSelectSearchVariant = (variant: SelectVariant = 'default'): boolean =>
  variant === 'search' || variant === 'multi-search';

/**
 * Вариант, по которому селект на деле работает. Встроенный режим — это всегда
 * поиск: строка поиска и есть его единственный орган управления (прототип
 * :1148), так что `default` в нём ведёт себя как `search`, а `multi` — как
 * `multi-search`. Фильтр, плейсхолдер и клавиатура берутся от этого варианта.
 */
export const resolveSelectVariant = (
  variant: SelectVariant = 'default',
  embedded = false,
): SelectVariant => {
  if (!embedded) {
    return variant;
  }
  return isSelectMultiVariant(variant) ? 'multi-search' : 'search';
};

const firstEnabledIndex = (options: SelectOption[]): number =>
  options.findIndex((option) => !option.disabled);

/**
 * Активный пункт списка — тот, что выберет Enter.
 *
 * Отдельный селект: выбранный, иначе первый. Так он вёл себя всегда, и его
 * потребители (профиль, трекер) на это опираются.
 *
 * Встроенный: первый доступный пункт — и на открытии, и на каждой смене строки
 * поиска. Так в прототипе: Enter берёт `opts[0]` (:2654), а не текущее значение.
 * Правило совпадения по подписи из :2655 прототип держит только для меток;
 * здесь его нет — первый пункт и есть лучшее совпадение локального фильтра.
 * Между сменами строки активный пункт не сбрасывается: иначе выбор в
 * множественном списке уводил бы клавиатуру к началу из-под пользователя.
 */
export const resolveSelectActiveIndex = ({
  options,
  variant = 'default',
  value,
  embedded = false,
  searchable = true,
  current = -1,
  currentValue,
  restart = true,
}: SelectActiveIndexInput): number => {
  if (embedded) {
    if (restart) {
      if (searchable) {
        return firstEnabledIndex(options);
      }
      // Без строки поиска Enter не берёт «лучшее совпадение»: на открытии
      // активен выбранный пункт, и стрелки идут от него (паттерн listbox APG).
      const picked = options.findIndex(
        (option) => !option.disabled && isSelectOptionSelected(variant, value, option.value),
      );
      return picked >= 0 ? picked : firstEnabledIndex(options);
    }
    // Пункт бережётся по значению: номер у него меняется, когда список
    // пересобран тем же запросом (смена панель / лист у строк пикера). Пункта
    // больше нет или он погас — первый доступный.
    if (currentValue !== undefined) {
      const same = options.findIndex((option) => option.value === currentValue);
      return same >= 0 && !options[same]?.disabled ? same : firstEnabledIndex(options);
    }
    const keep = current >= 0 && current < options.length && !options[current]?.disabled;
    return keep ? current : firstEnabledIndex(options);
  }
  const selectedIdx = options.findIndex((option) =>
    isSelectOptionSelected(variant, value, option.value),
  );
  if (selectedIdx >= 0) {
    return selectedIdx;
  }
  return options.length > 0 ? 0 : -1;
};

/**
 * Метка выбора в опции. У одиночного списка помечена только выбранная строка, у
 * множественного — каждая: заполненный кружок против полого. Так это устроено в
 * прототипе, и индикатор там один и всегда справа — чекбокс слева был бы вторым
 * тем же самым.
 *
 * Сами глифы контрактом пакета не являются: `core` не значится в `exports`, и
 * наружу метка попадает только отрисованной. Меняется она вместе с прототипом,
 * так что сверять её текст в тестах потребителя нечем и незачем.
 *
 * У одиночного встроенного списка метки нет вовсе: текущее значение там несёт
 * только подложка --s2 (прототип :1151, `bg` из :2639), а слово «текущий» —
 * мета пункта, её задаёт потребитель.
 */
export const resolveOptionMark = (
  selected: boolean,
  multiple: boolean,
  embedded = false,
  picker = false,
): string => {
  // Строка пикера отмечает выбранное точкой слева, в общем слоте (K-17), — метка
  // справа была бы вторым тем же самым.
  if (picker || (embedded && !multiple)) {
    return '';
  }
  if (selected) {
    return '●';
  }
  return multiple ? '○' : '';
};

const optionLabelToneClass: Record<SelectOptionTone, string | null> = {
  default: null,
  muted: selectClassNames.optionLabelMuted,
  accent: selectClassNames.optionLabelAccent,
};

/**
 * Классы подписи пункта: базовый и модификаторы тона и моно-гарнитуры. Одинаков
 * у отдельного списка и у встроенного — оба рисуют один и тот же пункт.
 * Подложку и рамку пункта (текущий, наведение, клавиатура) это не трогает: они
 * на самом пункте, а тон — только на подписи.
 */
export const resolveSelectOptionLabelClassName = ({
  tone = 'default',
  mono = false,
}: Pick<SelectOption, 'tone' | 'mono'>): string =>
  [
    selectClassNames.optionLabel,
    optionLabelToneClass[tone] ?? null,
    mono ? selectClassNames.optionLabelMono : null,
  ]
    .filter(Boolean)
    .join(' ');

/** Каретка компактного поля — текстовый ▾ (прототип :1091). */
export const SELECT_COMPACT_CHEVRON = '▾';

export const resolveSelectView = ({
  variant: variantInput = 'default',
  disabled = false,
  hasError = false,
  open: openInput = false,
  className,
  embedded = false,
  searchable = true,
  size = 'default',
  presentation = 'panel',
  keyboardNavigation = false,
  optionStyle = 'default',
  container = 'panel',
  detent = 'collapsed',
}: SelectViewInput): SelectView => {
  const variant = resolveSelectVariant(variantInput, embedded);
  // Встроенный список открыт всегда: закрывает его контейнер, а не он сам.
  const open = embedded || openInput;
  const isMulti = isSelectMultiVariant(variant);
  const isSearch = isSelectSearchVariant(variant);
  // Размер — свойство поля; у встроенного поля нет, и размер ему не к чему.
  // Компактным бывает только одиночный выбор без поиска: строку поиска и чипы
  // прототип в этом наборе не рисует, и поле собралось бы из двух языков.
  const isCompact = !embedded && size === 'compact' && variant === 'default';
  // Тач-цель — тоже свойство поля, но вариант ей не помеха: растёт только
  // высота, поиск и чипы живут в поле как обычно.
  const isTouch = !embedded && size === 'touch';
  // Чипы в поле стоят всегда, когда выбор множественный: в прототипе поле — это
  // кнопка с чипами и кареткой, а панель открывается под ней, ничего в поле не
  // подменяя. Строка поиска у multi-search приезжает к чипам, а не вместо них.
  // У встроенного поля нет — выбранное там видно по пунктам списка.
  const showChips = isMulti && !embedded;
  // Встроенный листом не бывает: его поверхность — контейнер (поповер), и лист
  // на узком экране даёт уже он.
  const isSheet = !embedded && presentation === 'sheet';
  // Встроенный без строки поиска (`searchable: false`) — только список, и фокус
  // держит он сам.
  const isListFocusable = embedded && !searchable;
  const showSearchInput = isSearch && !isSheet && (!isMulti || open) && !isListFocusable;
  const isPicker = optionStyle === 'picker';

  return {
    rootClassName: [
      selectClassNames.root,
      embedded ? selectClassNames.embedded : null,
      isCompact ? selectClassNames.compact : null,
      isTouch ? selectClassNames.touch : null,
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
    iconClassName: [selectClassNames.icon, open ? selectClassNames.iconOpen : null]
      .filter(Boolean)
      .join(' '),
    dropdownClassName: selectClassNames.dropdown,
    sheetLayerClassName: `${sheetClassNames.layer} ${selectClassNames.sheet}`,
    sheetBackdropClassName: sheetClassNames.backdrop,
    sheetExitClassName: sheetClassNames.exit,
    sheetSurfaceClassName: [
      sheetClassNames.surface,
      sheetClassNames.surfacePinned,
      resolveSheetDetentClassName(detent),
    ].join(' '),
    sheetContentClassName: sheetClassNames.content,
    listClassName: [
      selectClassNames.list,
      keyboardNavigation ? selectClassNames.listKeyboard : null,
      isPicker ? selectClassNames.listPicker : null,
    ]
      .filter(Boolean)
      .join(' '),
    optionClassName: selectClassNames.option,
    optionActiveClassName: selectClassNames.optionActive,
    optionSelectedClassName: selectClassNames.optionSelected,
    optionDisabledClassName: selectClassNames.optionDisabled,
    optionTextClassName: selectClassNames.optionText,
    optionLabelClassName: selectClassNames.optionLabel,
    optionHintClassName: selectClassNames.optionHint,
    optionMarkClassName: selectClassNames.optionMark,
    optionMetaClassName: selectClassNames.optionMeta,
    optionBadgeClassName: selectClassNames.optionBadge,
    optionLineClassName: selectClassNames.optionLine,
    optionIconClassName: selectClassNames.optionIcon,
    optionKeyClassName: selectClassNames.optionKey,
    optionKeyGapClassName: selectClassNames.optionKeyGap,
    optionSeparatorClassName: selectClassNames.optionSeparator,
    footerClassName: selectClassNames.footer,
    swatchClassName: selectClassNames.swatch,
    valueIconClassName: selectClassNames.valueIcon,
    emptyClassName: selectClassNames.empty,
    searchClassName: selectClassNames.searchInput,
    errorClassName: selectClassNames.errorMessage,
    isDisabled: disabled,
    isOpen: open,
    isMulti,
    isSearch,
    showChips,
    showSearchInput,
    showSheetSearch: isSearch && isSheet,
    isListFocusable,
    isSheet,
    // Каретка у всех вариантов: в прототипе каждое поле кончается ▾, лупы там нет.
    // У встроенного списка поля нет, а значит, и каретки.
    showChevron: !embedded,
    chevronGlyph: isCompact ? SELECT_COMPACT_CHEVRON : null,
    isEmbedded: embedded,
    isCompact,
    isPicker,
    isPickerSheet: isPicker && (embedded ? container === 'sheet' : isSheet),
  };
};

/** Зазор между полем и панелью — 5px из прототипа. */
export const SELECT_DROPDOWN_GAP = 5;

/** Отступ от края вьюпорта: панель не липнет к нему вплотную. */
export const SELECT_DROPDOWN_VIEWPORT_MARGIN = 8;

/**
 * Ширина панели `dropdownWidth: 'wide'` — список роли участника вики (WK-28.4,
 * `width:300px` у listbox при поле 132; AMBT-147). Литерал живёт в ките, а не в
 * продукте (ADR-031).
 */
export const SELECT_DROPDOWN_WIDE_WIDTH = 300;

/** Сколько пунктов видно без прокрутки; остальные уезжают в скролл. */
export const SELECT_DROPDOWN_VISIBLE_OPTIONS = 5;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Координаты панели списка по прямоугольнику поля.
 *
 * Панель рисуется порталом в `position: fixed`, поэтому считать всё приходится
 * самим — зато она не обрезается ни `overflow` карточки, ни её стекингом (только
 * так у Инея и Линзы работает настоящий `backdrop-filter`).
 *
 * Раскрывается вниз; если снизу не помещается, а сверху места больше — вверх.
 * Когда не хватает с обеих сторон, панель садится на большую сторону и
 * ужимается до неё: обрезанный снизу список хуже короткого со скроллом.
 *
 * Ширина — с поле. С `contentWidth` панель растёт до самого широкого пункта,
 * но не шире вьюпорта за вычетом полей, и край прижимается уже по этой ширине:
 * иначе широкая панель у правого края вылезала бы за него. Рост нужен
 * компактному полю: оно уже любого пункта. В прототипе там нативный select, и
 * его список UA и так растёт до пункта — своего значения у прототипа нет, это
 * решение кита (ADR-032, решение 3).
 *
 * `minWidth` держит панель не уже предела (`wide`), с тем же потолком по
 * вьюпорту. `align: 'end'` ставит правый край панели на правый край поля —
 * панель шире поля растёт влево; к краю вьюпорта она прижимается так же.
 */
export const planSelectDropdownPosition = ({
  anchor,
  viewport,
  contentHeight,
  visibleHeight = 0,
  contentWidth = 0,
  minWidth = 0,
  align = 'start',
}: SelectDropdownPlanInput): SelectDropdownPlan => {
  const desired = visibleHeight > 0 ? Math.min(contentHeight, visibleHeight) : contentHeight;

  const spaceBelow = viewport.height - anchor.bottom - SELECT_DROPDOWN_GAP;
  const spaceAbove = anchor.top - SELECT_DROPDOWN_GAP;
  const roomBelow = spaceBelow - SELECT_DROPDOWN_VIEWPORT_MARGIN;
  const roomAbove = spaceAbove - SELECT_DROPDOWN_VIEWPORT_MARGIN;

  const placement: SelectDropdownPlan['placement'] =
    desired > roomBelow && roomAbove > roomBelow ? 'top' : 'bottom';

  const room = placement === 'bottom' ? roomBelow : roomAbove;
  const maxHeight = Math.max(Math.min(desired, room), 0);

  const top =
    placement === 'bottom'
      ? anchor.bottom + SELECT_DROPDOWN_GAP
      : anchor.top - SELECT_DROPDOWN_GAP - maxHeight;

  // Не уже поля; шире — только до естественной ширины или предела и не за вьюпорт.
  const width = Math.max(
    anchor.width,
    Math.min(
      Math.max(contentWidth, minWidth),
      viewport.width - 2 * SELECT_DROPDOWN_VIEWPORT_MARGIN,
    ),
  );

  const desiredLeft = align === 'end' ? anchor.left + anchor.width - width : anchor.left;
  const left = clamp(
    desiredLeft,
    SELECT_DROPDOWN_VIEWPORT_MARGIN,
    viewport.width - width - SELECT_DROPDOWN_VIEWPORT_MARGIN,
  );

  return { left, top, width, maxHeight, placement };
};

/**
 * Проверка пропсов, которую типы Vue не выразят: там `aria-label` — атрибут, а
 * не проп. Возвращает тексты предупреждений; печатать их в dev-сборке — дело
 * адаптера.
 *
 * - Компактному полю и встроенному списку подписи не положено, и имя combobox
 *   держится на `aria-label` (встроенному годится и `label` — он ляжет туда же).
 *   Без имени скринридер прочтёт только плейсхолдер или ничего.
 * - Компактным бывает только `variant: 'default'` — с другим размер не действует.
 * - `searchable: false` — ось встроенного списка; у отдельного поиск задаёт `variant`.
 */
export const resolveSelectPropsWarnings = ({
  variant = 'default',
  size = 'default',
  embedded = false,
  searchable = true,
  label,
  ariaLabel,
}: SelectPropsCheckInput): string[] => {
  const warnings: string[] = [];
  const named = Boolean(ariaLabel?.trim());
  if (embedded && !named && !label?.trim()) {
    warnings.push(
      '[ambt-ui-kit] Select: an embedded list has no visible label — pass aria-label (or label) to name it.',
    );
  }
  if (!embedded && !searchable) {
    warnings.push(
      '[ambt-ui-kit] Select: searchable={false} applies only to an embedded list; a standalone field takes search from variant.',
    );
  }
  if (!embedded && size === 'compact') {
    if (!named) {
      warnings.push(
        '[ambt-ui-kit] Select: size="compact" has no visible label — pass aria-label to name it.',
      );
    }
    if (variant !== 'default') {
      warnings.push(
        `[ambt-ui-kit] Select: size="compact" supports only variant="default"; "${variant}" renders at the default size.`,
      );
    }
  }
  return warnings;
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
  // Ключ задачи строки пикера (`keyLabel`) написан на строке перед названием —
  // по нему её и ищут («DEV-3»), в том числе вместе с названием.
  return options.filter((option) =>
    (option.keyLabel ? `${option.keyLabel} ${option.label}` : option.label)
      .toLowerCase()
      .includes(normalized),
  );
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

/**
 * Пункты, которые выводит строка пикера в листе: невыбираемых там нет (решение
 * владельца 06.10, K-17; ADR-063 р. 5). От 768 погашенный пункт остаётся на месте
 * с причиной второй строкой. Отбрасываются до клавиатуры и пустого состояния:
 * стрелки, Enter и «пусто» видят ровно то, что нарисовано.
 */
export const hideUnselectableSelectOptions = (
  options: SelectOption[],
  hide: boolean,
): SelectOption[] => (hide ? options.filter((option) => !option.disabled) : options);

/**
 * Классы пояснения пункта. Краску `warn` пояснение берёт только в строке пикера
 * и только у выбираемого пункта: у погашенного это причина, а не последствие.
 */
export const resolveSelectOptionHintClassName = (
  { hintTone = 'default', disabled = false }: Pick<SelectOption, 'hintTone' | 'disabled'>,
  picker = false,
): string =>
  picker && hintTone === 'warn' && !disabled
    ? `${selectClassNames.optionHint} ${selectClassNames.optionHintWarn}`
    : selectClassNames.optionHint;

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

/**
 * Прокрутка списка, при которой активный пункт целиком в видимой зоне.
 *
 * Считаем сами, а не `scrollIntoView`: тот двигает ВСЕ прокручиваемые предки,
 * включая документ, а прокрутка страницы закрывает панель (слушатель scroll в
 * адаптерах). Здесь двигается ровно один узел — сам список.
 *
 * Пункт уже видно — прокрутка не меняется, иначе список дёргался бы на каждом
 * шаге. Отступы списка держим свободными: под ними пункт заезжает под
 * скругление панели.
 */
export const resolveActiveOptionScrollTop = ({
  scrollTop,
  clientHeight,
  paddingTop,
  paddingBottom,
  optionTop,
  optionHeight,
}: SelectOptionScrollInput): number => {
  const atTop = optionTop - paddingTop;
  if (scrollTop > atTop) {
    return Math.max(0, atTop);
  }

  const atBottom = optionTop + optionHeight + paddingBottom - clientHeight;
  if (scrollTop < atBottom) {
    // Пункт выше видимой зоны — не прячем его верх ради низа: так ведёт себя
    // единственный случай, когда пункт крупнее самой зоны.
    return Math.max(0, Math.min(atBottom, atTop));
  }

  return scrollTop;
};

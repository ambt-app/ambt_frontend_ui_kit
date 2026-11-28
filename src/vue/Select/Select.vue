<script setup lang="ts">
import { ArrowIcon } from '@ambt-app/icons/vue';
import {
  type CSSProperties,
  computed,
  type FunctionalComponent,
  getCurrentInstance,
  inject,
  nextTick,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  type VNode,
  watch,
  watchEffect,
} from 'vue';
import {
  findSelectOption,
  getDisplayedSelectOptions,
  getSelectedSelectOptions,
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
  resolveSelectPropsWarnings,
  resolveSelectVariant,
  resolveSelectView,
  resolveSheetHandleView,
  resolveSheetTitle,
  type SelectDropdownPlan,
  type SelectOption,
  SHEET_EXIT_GLYPH,
  scrollActiveOptionIntoView,
  toggleSelectValue,
  trackSheetKeyboardInset,
} from '../../core';
import { POPOVER_PRESENTATION_KEY } from '../Popover/lib/presentation';
import { useSheetControl } from '../shared/useSheetControl';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { isRenderable } from './lib/slotContent';
import type { SelectProps } from './model/types';
import SelectListbox from './SelectListbox.vue';
import SelectMultiChips from './SelectMultiChips.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectProps>(), {
  variant: 'default',
  disabled: false,
  // Иначе Vue Boolean-проп без значения станет `false`.
  open: undefined,
  // То же: в типе есть `false`, и без умолчания лист терял бы заголовок.
  sheetTitle: undefined,
  defaultOpen: false,
  modelValue: undefined,
  defaultValue: undefined,
  searchValue: undefined,
  defaultSearchValue: '',
  filterOptions: undefined,
  emptyText: 'No options',
  embedded: false,
  searchable: true,
  size: 'default',
  presentation: 'auto',
  dropdownAlign: 'start',
  dropdownWidth: 'field',
  closeLabel: 'Close',
  expandLabel: 'Expand',
  collapseLabel: 'Collapse',
  optionStyle: 'default',
  footer: undefined,
});

const slots = defineSlots<{
  /**
   * Иконка 16 перед подписью строки пикера (`optionStyle: 'picker'`) — тип задачи
   * и т. п. Кит глифов не зашивает. Погашенному пункту слот ставит `--sub`:
   * иконка на `currentColor` гаснет вместе с подписью, свою краску потребитель
   * гасит сам (`option.disabled`). Пустой слот (`v-if` у пункта без типа) места
   * не занимает. Имя как `renderOptionIcon` в React-адаптере.
   */
  'option-icon'?: (scope: { option: SelectOption }) => VNode[];
  /**
   * Значок 16 перед подписью выбранного в закрытом поле — уровень приоритета в
   * «Новой задаче» (`<PriorityIcon :level="…" decorative />`, TW-13.36…13.38).
   * Скоуп — выбранная опция; пустой слот (`v-if`) места не занимает. Зазор 8 —
   * поля. Значок — рисунок (`aria-hidden`): имя полю даёт подпись. Только
   * одиночный выбор без поиска (и компактное поле). Имя как `renderValueIcon` в
   * React-адаптере.
   */
  'value-icon'?: (scope: { option: SelectOption }) => VNode[];
}>();

/**
 * Узлы значка выбранного или `null`. Слот зовётся в рендере, а не в `computed`:
 * объект слотов нереактивен (довод у `PopupItem`).
 */
const valueIcon = (option: SelectOption): VNode[] | null => {
  const nodes = slots['value-icon']?.({ option });
  return nodes && isRenderable(nodes) ? nodes : null;
};

/** Рендер уже собранных узлов — тот же приём, что у `SelectListbox`. */
const VNodes: FunctionalComponent<{ nodes: VNode[] }> = ({ nodes }) => nodes;

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]];
  'update:open': [open: boolean];
  'update:searchValue': [query: string];
}>();

const attrs = useAttrs();
const instance = getCurrentInstance();
const generatedId = useId();
const rootRef = ref<HTMLElement | null>(null);
const fieldRef = ref<HTMLElement | null>(null);
const dropdownRef = ref<HTMLElement | null>(null);
const searchRef = ref<HTMLInputElement | null>(null);
const plan = ref<SelectDropdownPlan | null>(null);
const portalTarget = ref<HTMLElement | null>(null);
const uncontrolledSearch = ref(props.defaultSearchValue);
const activeIndex = ref(-1);
/**
 * Список ведут с клавиатуры — открыли клавишей, ходят стрелками или набирают
 * запрос — до закрытия. Открытие пальцем или мышью признак не ставит. По нему
 * лист на тач-устройстве показывает рамку активного пункта: `hover: none`
 * говорит о пальце, но не о том, что клавиатуры нет (планшет с клавиатурой).
 */
const keyboardNavigation = ref(false);
const uncontrolledOpen = ref(props.defaultOpen);
const uncontrolledValue = ref<string | string[] | undefined>(
  props.defaultValue ??
    (isSelectMultiVariant(resolveSelectVariant(props.variant, props.embedded)) ? [] : undefined),
);
// Инвалидирует отложенный focus после nextTick (Escape/close не должен reopen через @focus).
let focusRequestId = 0;

const id = computed(() => props.id ?? generatedId);
const listboxId = computed(() => `${id.value}-listbox`);
const errorId = computed(() => `${id.value}-error`);
const labelId = computed(() => `${id.value}-label`);
const sheetTitleId = computed(() => `${id.value}-sheet-title`);

// Встроенный список — всегда поиск: фильтр и клавиатура берутся от этого варианта.
const variant = computed(() => resolveSelectVariant(props.variant, props.embedded));
const isMulti = computed(() => isSelectMultiVariant(variant.value));
const isSearch = computed(() => isSelectSearchVariant(variant.value));

const isValueControlled = computed(() => props.modelValue !== undefined);
const isOpenControlled = computed(() => props.open !== undefined);
const isSearchControlled = computed(() => props.searchValue !== undefined);
// Подписка на update:searchValue без controlled prop — async-режим, как onSearchChange в React.
const hasSearchListener = computed(() => {
  const vnodeProps = instance?.vnode.props;
  return Boolean(vnodeProps?.['onUpdate:searchValue']);
});
const externalSearch = computed(() => isSearchControlled.value || hasSearchListener.value);

/**
 * Дойдёт ли Esc до того, кто на него закроется.
 *
 * Встроенный список сам не прячется — закрытие только сообщается наружу, и без
 * подписки на `update:open` не закрывает никого. Пометить такое нажатие
 * `preventDefault` нельзя: по договорённости кита (1674fde) пометка значит «я
 * обработал», и поповер-контейнер её пропускает (`shouldPopoverTakeEscape`).
 * Раз поповер модален и для клавиатуры, Esc в нём — единственный выход, и
 * отнимать его нажатием, которое ничего не закрыло, значит запереть
 * пользователя в панели. Подписка ищется так же, как у `update:searchValue`.
 */
const escapeReachesSomeone = computed(
  () => !props.embedded || Boolean(instance?.vnode.props?.['onUpdate:open']),
);

const value = computed(() =>
  normalizeSelectValue(
    variant.value,
    isValueControlled.value ? props.modelValue : uncontrolledValue.value,
  ),
);

// Встроенный открыт всегда: закрывает его контейнер, а сам он только сообщает.
const open = computed(
  () => props.embedded || (isOpenControlled.value ? Boolean(props.open) : uncontrolledOpen.value),
);

const query = computed(() =>
  isSearchControlled.value ? (props.searchValue ?? '') : uncontrolledSearch.value,
);

const hasError = computed(() => Boolean(props.error));

// Встроенному вид не нужен: лист ему даёт контейнер, и ширину окна он не слушает.
const resolvedPresentation = useSheetPresentation(() =>
  props.embedded ? 'panel' : props.presentation,
);
/** Вид поповера вокруг встроенного списка: лист меняет строки пикера (K-17). */
const container = inject(
  POPOVER_PRESENTATION_KEY,
  computed(() => 'panel' as const),
);

/**
 * Вид читается из `view` и документными слушателями: они вешаются на время
 * открытия, а смена ширины при открытом списке меняет вид, не закрывая его.
 * Ссылки «на свежее», как в React (`sheetRef`), не нужно — computed и так
 * отдаёт текущее значение в момент события.
 */
/**
 * Положение листа, ручка и смахивание (L3-15, L3-24g). Открытый лист не
 * сжимается — держит достигнутую высоту, и строка поиска не едет вниз, пока
 * сужается выдача. Снимается на закрытии, на возврате к панели и на
 * размонтировании — как в React. Смахнутый лист закрывается, как нажатием на
 * затемнение.
 */
const sheetDetent = useSheetControl({
  active: () => open.value && !props.embedded && resolvedPresentation.value === 'sheet',
  layer: dropdownRef,
  hold: true,
  onDismiss: () => setOpen(false),
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSelectView({
    variant: variant.value,
    disabled: props.disabled,
    hasError: hasError.value,
    open: open.value,
    className: consumerClass || undefined,
    embedded: props.embedded,
    searchable: props.searchable,
    size: props.size,
    presentation: resolvedPresentation.value,
    keyboardNavigation: keyboardNavigation.value,
    optionStyle: props.optionStyle,
    container: container.value,
    detent: sheetDetent.value,
  });
});

/** Строка поиска — в поле или в листе. Фокус на открытии уходит в неё. */
const hasSearchInput = computed(() => view.value.showSearchInput || view.value.showSheetSearch);

const defaultPlaceholder = computed(
  () => props.placeholder ?? (isSearch.value ? 'Search...' : 'Select an option'),
);

// Строки пикера в листе невыбираемых пунктов не выводят (K-17) — отбрасываем
// их здесь, до клавиатуры и пустого состояния.
const filteredOptions = computed(() =>
  hideUnselectableSelectOptions(
    getDisplayedSelectOptions(props.options, query.value, {
      variant: variant.value,
      filterOptions: props.filterOptions,
      externalSearch: externalSearch.value,
    }),
    view.value.isPickerSheet,
  ),
);

/** Строка состояния строк пикера — под списком, вне его прокрутки. */
const showFooter = computed(() => view.value.isPicker && Boolean(props.footer));

const selectedOptions = computed(() => getSelectedSelectOptions(props.options, value.value));
const singleSelected = computed(() =>
  findSelectOption(props.options, typeof value.value === 'string' ? value.value : undefined),
);

const searchInputValue = computed(() =>
  // multi-search открыт → только query; search закрыт → label выбранной опции.
  open.value || isMulti.value ? query.value : (singleSelected.value?.label ?? ''),
);

const activeOptionId = computed(() => {
  const option = filteredOptions.value[activeIndex.value];
  return option ? `${id.value}-option-${option.value}` : undefined;
});

// `aria-label` ложится на combobox (поле или строку поиска), а не на корень:
// имя нужно тому элементу, который получает фокус.
const ariaLabel = computed(() => attrs['aria-label'] as string | undefined);

/**
 * Заголовок листа: свой (`sheetTitle`), иначе подпись поля, иначе его имя.
 * Свой заголовок, отличный от имени, список не подписывает — тогда имя несёт
 * `aria-label` списка.
 */
const sheetTitle = computed(() =>
  resolveSheetTitle(props.sheetTitle, props.label ?? ariaLabel.value),
);

/** Оформление листа — `ActionSheet`: ручка и заголовок, если есть что в нём писать. */
const sheetView = computed(() =>
  resolveActionSheetView({ hasTitle: sheetTitle.value.text !== null }),
);
const sheetHandle = computed(() =>
  resolveSheetHandleView({
    detent: sheetDetent.value,
    expandLabel: props.expandLabel,
    collapseLabel: props.collapseLabel,
  }),
);

// У Vue `aria-label` — атрибут, а не проп, и типом его не потребовать: без имени
// компактное поле и встроенный список предупреждают в dev-сборке. process.env, а
// не import.meta.env: как у Button, значение подставляет бандлер потребителя.
if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
  watchEffect(() => {
    for (const warning of resolveSelectPropsWarnings({
      variant: props.variant,
      size: props.size,
      embedded: props.embedded,
      searchable: props.searchable,
      label: props.label,
      ariaLabel: ariaLabel.value,
    })) {
      console.warn(warning);
    }
  });
}

const rootAttrs = computed(() => {
  const { class: _class, 'aria-label': _ariaLabel, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.rootClassName,
  };
});

const setSearchQuery = (next: string) => {
  if (!isSearchControlled.value) {
    uncontrolledSearch.value = next;
  }
  emit('update:searchValue', next);
};

const setOpen = (next: boolean) => {
  // Выключенное поле не открывается, но закрыться ему не мешаем: лист,
  // открытый до выключения (multi, сохранение на каждый выбор), иначе нечем
  // было бы закрыть — затемнение перекрывает экран, а Esc на таче нет.
  if (next && view.value.isDisabled) {
    return;
  }
  // Лист уходит из документа вместе с фокусом, если тот был в нём (строка
  // поиска, затемнение под пальцем), и фокус упал бы в `body`. Возвращаем его
  // на поле ДО снятия листа, пока поле ещё можно найти: так следующий Tab идёт
  // от поля, а не от конца документа. `preventScroll` — фокус не должен
  // двигать страницу под закрывающимся листом.
  if (
    !next &&
    view.value.isSheet &&
    dropdownRef.value?.contains(document.activeElement) &&
    fieldRef.value
  ) {
    fieldRef.value.focus({ preventScroll: true });
  }
  if (props.embedded) {
    // Список на месте не прячется и строку не сбрасывает: закрытие только
    // сообщается наружу, а убирает список контейнер (прототип :2623, closeP).
    if (!next) {
      emit('update:open', false);
    }
    return;
  }
  if (!next) {
    // Отменить pending searchRef.focus() из watch(open) — иначе @focus снова откроет.
    focusRequestId += 1;
  }
  if (!isOpenControlled.value) {
    uncontrolledOpen.value = next;
  }
  emit('update:open', next);
  if (!next) {
    activeIndex.value = -1;
    if (isSearch.value) {
      // Сброс query при закрытии; в controlled — через update:searchValue('').
      setSearchQuery('');
    }
  }
};

const setValue = (next: string | string[]) => {
  if (!isValueControlled.value) {
    uncontrolledValue.value = next;
  }
  emit('update:modelValue', next);
};

const selectOption = (optionValue: string) => {
  const option = props.options.find((item) => item.value === optionValue);
  if (!option || option.disabled || view.value.isDisabled) {
    return;
  }
  const next = toggleSelectValue(variant.value, value.value, optionValue);
  setValue(next);
  if (!isMulti.value) {
    setOpen(false);
    // setOpen уже сбрасывает search при закрытии.
  }
};

const isSelected = (optionValue: string) =>
  isSelectOptionSelected(variant.value, value.value, optionValue);

/**
 * Просьба довести активный пункт до видимой зоны. Флаг, а не watcher по
 * activeIndex: у отдельного селекта наведение мышью тоже меняет индекс, а
 * прыжок списка под неподвижным курсором раздражает — при наведении пункт и так
 * виден.
 */
let shouldScrollActive = false;
/** Состояние прошлой синхронизации: по нему видно, что именно изменилось. */
let syncedOpen = false;
let syncedQuery = '';
/** Выдача прошлой синхронизации: по ней номер активного пункта переводится в значение. */
let syncedOptions: SelectOption[] = [];
/** Строки пикера были в листе на прошлой синхронизации. */
let syncedPickerSheet = false;

const moveActive = (delta: number) => {
  if (filteredOptions.value.length === 0) {
    return;
  }
  const start = activeIndex.value < 0 ? (delta > 0 ? -1 : 0) : activeIndex.value;
  let next = start;
  for (let i = 0; i < filteredOptions.value.length; i += 1) {
    next = (next + delta + filteredOptions.value.length) % filteredOptions.value.length;
    if (!filteredOptions.value[next]?.disabled) {
      activeIndex.value = next;
      return;
    }
  }
};

const onTriggerKeyDown = (event: KeyboardEvent) => {
  if (view.value.isDisabled) {
    return;
  }
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      keyboardNavigation.value = true;
      if (!open.value) {
        setOpen(true);
      } else {
        moveActive(1);
        shouldScrollActive = true;
      }
      break;
    case 'ArrowUp':
      event.preventDefault();
      keyboardNavigation.value = true;
      if (!open.value) {
        setOpen(true);
      } else {
        moveActive(-1);
        shouldScrollActive = true;
      }
      break;
    case 'Enter':
    case ' ':
      // В строке поиска (в поле или в листе) пробел — символ ввода, не выбор
      // опции. Поле-кнопка листа поисковых вариантов строки не держит, и
      // пробел на нём открывает список.
      if (event.key === ' ' && (event.currentTarget as HTMLElement | null)?.tagName === 'INPUT') {
        break;
      }
      event.preventDefault();
      if (!open.value) {
        // Открыли с клавиатуры — следующий Enter выберет активный пункт, и
        // рамка на нём нужна уже сейчас, а не после первой стрелки.
        keyboardNavigation.value = true;
        setOpen(true);
      } else {
        const activeOption = filteredOptions.value[activeIndex.value];
        if (activeIndex.value >= 0 && activeOption) {
          selectOption(activeOption.value);
        }
      }
      break;
    case 'Tab':
      // Лист закрывается с уходом фокуса: затемнение во весь экран осталось бы
      // над страницей, а фокус — на элементе под ним, невидимом и недоступном
      // пальцу. У панели скрима нет, и уход фокуса ей безвреден. Без
      // `preventDefault`: Tab идёт своим порядком. Из строки поиска листа фокус
      // сначала вернётся на поле (`setOpen`), и следующий элемент считается от
      // поля, как у панели.
      if (open.value && view.value.isSheet) {
        setOpen(false);
      }
      break;
    case 'Escape':
      // Встроенный открыт всегда: Esc в строке поиска закрывает контейнер
      // (прототип :2695). preventDefault — чтобы шторка под поповером этот Esc
      // пропустила, но только когда закрывать и правда есть кому
      // (`escapeReachesSomeone`).
      if (open.value && escapeReachesSomeone.value) {
        event.preventDefault();
        setOpen(false);
      }
      break;
    default:
      break;
  }
};

const onFieldClick = () => {
  if (view.value.isDisabled) {
    return;
  }
  if (view.value.showSearchInput) {
    setOpen(true);
    searchRef.value?.focus({ preventScroll: true });
    return;
  }
  setOpen(!open.value);
};

const onSearchInput = (event: Event) => {
  const target = event.target as HTMLInputElement;
  // Набор в строке поиска — клавиатура, в том числе экранная: Enter выберет
  // первый пункт выдачи, и рамка показывает, какой именно.
  keyboardNavigation.value = true;
  setSearchQuery(target.value);
  if (!open.value) {
    setOpen(true);
  }
};

const onOutsidePointerDown = (event: MouseEvent) => {
  // Слушатели висят только при open, но early-return — страховка от гонок.
  if (!open.value) {
    return;
  }
  const target = event.target as Node;
  // Панель уехала телепортом и корнем больше не накрывается — проверяем обе.
  if (!rootRef.value?.contains(target) && !dropdownRef.value?.contains(target)) {
    setOpen(false);
  }
};

// Скролл страницы уводит поле из-под панели: та посчитана по координатам
// вьюпорта и вслед за полем не поедет. Прототип в этом месте закрывает —
// закрываем и мы. Прокрутка внутри самой панели наверх не всплывает. Лист
// от поля не зависит и прокруткой не закрывается — как лист меню: подъём
// экранной клавиатуры на iOS прокручивает страницу, и лист с поиском
// закрылся бы тем же касанием, которым в поиск поставили курсор.
const onDocumentScroll = (event: Event) => {
  if (!open.value || view.value.isSheet || dropdownRef.value?.contains(event.target as Node)) {
    return;
  }
  setOpen(false);
};

/**
 * Замер панели: сразу после вставки в документ и на каждом ресайзе.
 *
 * nextTick обязателен — до него телепорт ещё не вставил панель, мерить нечего.
 */
const measure = () => {
  const field = fieldRef.value;
  const list = dropdownRef.value;
  if (field && list) {
    // В верхний слой — до замера: попадание туда снимает обрезку чужими
    // контекстами, а размеры панели от этого не меняются. У листа поднимается
    // слой целиком: затемнение обязано лечь поверх страницы.
    raiseSelectDropdown(list);
    if (view.value.isSheet) {
      // Лист поле не мерит: он прижат к низу экрана. Над экранной клавиатурой
      // его держит отдельный watcher ниже.
      plan.value = null;
      return;
    }
    // Компактное поле уже любого пункта: его панель растёт до самого широкого.
    plan.value = measureSelectDropdown(field, list, {
      fitContent: view.value.isCompact,
      width: props.dropdownWidth,
      align: props.dropdownAlign,
    });
  }
};

const onWindowResize = () => measure();

/**
 * Нажатие в листе не уводит фокус — кроме строки поиска, где оно ставит
 * каретку. Ручка, заголовок и поля листа не фокусируемы, и по умолчанию
 * нажатие на них роняло бы фокус в `body`: стрелки и Enter переставали бы
 * доходить до списка, а закрытие не нашло бы, откуда вернуть фокус на поле.
 * Затемнение — то же место листа: отдельной отмены ему больше не нужно.
 * Прокрутку касанием и колесом отмена `mousedown` не трогает.
 *
 * Всплытие не гасим, в отличие от React: телепорт всплывает по DOM, а не по
 * дереву компонентов, и до `onClick` строки или карточки, в которой стоит
 * поле, нажатие в листе и так не доходит. Документ его видит, как видит и
 * нажатие в панели: `onOutsidePointerDown` сам отличает нажатие в листе от
 * нажатия мимо.
 */
const onSheetMouseDown = (event: MouseEvent) => {
  if (event.target !== searchRef.value) {
    event.preventDefault();
  }
};

const dropdownStyle = computed<CSSProperties>(() =>
  // Пока панель не измерена, координат ещё нет: показывать её в углу нельзя.
  plan.value
    ? {
        left: `${plan.value.left}px`,
        top: `${plan.value.top}px`,
        width: `${plan.value.width}px`,
        maxHeight: `${plan.value.maxHeight}px`,
      }
    : { visibility: 'hidden' },
);

/**
 * Esc — в фазе capture и с preventDefault. Фокус может стоять не на поле, а на
 * пункте списка (после щелчка по пункту multi) или вовсе на body — тогда
 * обработчик поля молчит, и Esc доходил до документа необработанным. Шторка
 * слушает документ с setup, то есть раньше списка, и в bubble закрылась бы тем
 * же нажатием вместе с правкой. Capture успевает раньше неё, а на
 * preventDefault она смотрит (Drawer, коммит 1674fde).
 */
const onDocumentKeyDown = (event: KeyboardEvent) => {
  if (!open.value) {
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    setOpen(false);
  }
};

// Закрытие по outside/Escape/scroll только пока open (parity с React).
// immediate: defaultOpen=true должен повесить слушатели на mount.
// Встроенному списку эти слушатели не положены: щелчок мимо, прокрутку и Esc на
// документе обрабатывает контейнер. Иначе первый же оборот колеса над списком
// (скролл в capture ловится и изнутри, а панели-исключения у встроенного нет) и
// щелчок по отступу поповера закрывали бы его.
watch(
  [open, () => props.embedded],
  ([isOpen, embedded], _prev, onCleanup) => {
    if (!isOpen || embedded) {
      return;
    }
    document.addEventListener('mousedown', onOutsidePointerDown);
    document.addEventListener('keydown', onDocumentKeyDown, true);
    window.addEventListener('scroll', onDocumentScroll, true);
    window.addEventListener('resize', onWindowResize);
    onCleanup(() => {
      document.removeEventListener('mousedown', onOutsidePointerDown);
      document.removeEventListener('keydown', onDocumentKeyDown, true);
      window.removeEventListener('scroll', onDocumentScroll, true);
      window.removeEventListener('resize', onWindowResize);
    });
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onOutsidePointerDown);
  document.removeEventListener('keydown', onDocumentKeyDown, true);
  window.removeEventListener('scroll', onDocumentScroll, true);
  window.removeEventListener('resize', onWindowResize);
});

// Координаты панели пересчитываются и при открытии, и при смене состава списка:
// от числа пунктов зависит и высота, и то, хватает ли места снизу.
const syncDropdown = async () => {
  // Встроенному телепорт и план не нужны: он на месте.
  if (!open.value || props.embedded) {
    plan.value = null;
    portalTarget.value = null;
    return;
  }
  // Цель портала берётся от поля: телепорт в `body` унёс бы панель из модалки,
  // внутри которой её открыли.
  portalTarget.value = resolveSelectDropdownTarget(fieldRef.value);
  await nextTick();
  measure();
};

// Смена вида при открытом списке — новый узел под `dropdownRef` (слой листа
// вместо панели или наоборот): его тоже поднимают в верхний слой, а панель
// мерят заново.
watch(
  [
    open,
    filteredOptions,
    () => props.embedded,
    () => view.value.isSheet,
    () => props.dropdownWidth,
    () => props.dropdownAlign,
  ],
  syncDropdown,
  { immediate: true },
);

/**
 * Лист держится над экранной клавиатурой — у поисковых вариантов в нём строка
 * ввода (`trackSheetKeyboardInset`). Слой берётся из ref после патча: на смене
 * вида узел под ним новый, и подписка переезжает вместе с ним. Отписка — на
 * закрытии, на возврате к панели и на размонтировании.
 */
watch(
  [open, () => view.value.isSheet, dropdownRef],
  ([isOpen, isSheet, layer], _previous, onCleanup) => {
    if (!isOpen || !isSheet || !layer) {
      return;
    }
    onCleanup(trackSheetKeyboardInset(layer));
  },
  { flush: 'post' },
);

/**
 * Фокус на поле, когда лист ушёл, кем бы он ни был закрыт: управляемый `open`
 * родитель снимает и сам (сброс формы, таймер), мимо `setOpen`, и возврат
 * фокуса там не срабатывает. Очистка бежит при следующем срабатывании, то есть
 * на закрытии или на смене вида, а `flush: 'post'` ставит её после патча: слой
 * к этому моменту снят, и фокус, стоявший в нём (строка поиска), браузер уже
 * сбросил в `body`. Движок, который оставил бы его на отцепленном узле, ловит
 * `isConnected`. `sync` здесь не годится: на управляемом закрытии он сработал
 * бы посреди рендера родителя, пока слой ещё в документе.
 *
 * Фокус, который ушёл куда-то сам (окно, открытое выбором), не трогаем, — как
 * и тот, что `setOpen` уже вернул на поле. Поле может оказаться и не
 * фокусируемым — обёрткой строки поиска панели, когда лист сменился панелью на
 * ходу: тогда `focus()` ничего не делает, и фокус в строку поля ставит watcher
 * смены вида ниже.
 */
watch(
  [open, () => view.value.isSheet],
  ([isOpen, isSheet], _previous, onCleanup) => {
    if (!isOpen || !isSheet) {
      return;
    }
    onCleanup(() => {
      const active = document.activeElement;
      const lost = active === null || active === document.body || !active.isConnected;
      const field = fieldRef.value;
      if (lost && field?.isConnected) {
        field.focus({ preventScroll: true });
      }
    });
  },
  { flush: 'post', immediate: true },
);

// Повтор после монтирования нужен ровно для `defaultOpen`: immediate-проход
// отрабатывает ещё в setup, где поля в документе нет, и цель вырождается в
// `body`. Здесь ссылка на поле уже есть — Teleport переносит панель в найденный
// `<dialog>` тем же кадром. На обычном открытии по клику поле смонтировано
// заранее, watcher считает цель сразу и переносить нечего.
onMounted(syncDropdown);

// Синхронизация activeIndex при open / смене фильтра / value (parity с React).
watch(
  [open, filteredOptions, value, variant, () => props.embedded, () => props.searchable],
  ([isOpen]) => {
    if (!isOpen) {
      syncedOpen = false;
      // Признак клавиатуры живёт до закрытия — любого, и управляемого `open`
      // тоже: следующее открытие пальцем снова без рамки на первом пункте.
      keyboardNavigation.value = false;
      return;
    }
    const restart = !syncedOpen || syncedQuery !== query.value;
    // Смена панель / лист у строк пикера пересобирает список тем же запросом:
    // активный пункт остаётся тем же, но встаёт на другое место.
    const sheetFlipped = syncedPickerSheet !== view.value.isPickerSheet;
    activeIndex.value = resolveSelectActiveIndex({
      options: filteredOptions.value,
      variant: variant.value,
      value: value.value,
      embedded: props.embedded,
      searchable: props.searchable,
      current: activeIndex.value,
      currentValue: syncedOptions[activeIndex.value]?.value,
      restart,
    });
    // Прокрутку просим только на открытии и смене строки поиска: там пункт
    // может лежать далеко внизу, а панель всегда открывается в начале списка.
    // На смене value просить нельзя — в multi выбор не закрывает панель,
    // activeIndex уезжает на первый выбранный, и список прыгал бы к нему
    // из-под курсора, подставляя под следующий клик чужой пункт.
    //
    // Сравнение по строке, а не по идентичности `filteredOptions`: потребитель
    // вправе передавать инлайновый массив `options`, и тогда каждый рендер
    // родителя выглядел бы как смена фильтра — тот самый прыжок в multi.
    if ((restart || sheetFlipped) && filteredOptions.value.length > 0) {
      shouldScrollActive = true;
    }
    syncedOpen = true;
    syncedQuery = query.value;
    syncedOptions = filteredOptions.value;
    syncedPickerSheet = view.value.isPickerSheet;
  },
  { immediate: true },
);

/**
 * Прокрутка к активному пункту зависит и от плана: до него у панели нет
 * max-height, список не ограничен, и «пункт уже виден» верно для любого пункта.
 * `flush: 'post'` — чтобы класс активного пункта уже стоял в разметке.
 * Встроенному плана ждать незачем: предел высоты у его списка задан в стилях,
 * а прокручивается он внутри корня.
 *
 * Листу плана не ждать тоже: координат у него нет, а список виден сразу. Плана
 * у него не бывает, поэтому сигнал «список уже в документе» — сам узел под
 * `dropdownRef`: без него повторное открытие на том же активном пункте не
 * дёргало бы watcher вовсе.
 *
 * По той же причине у листа и встроенного списка источник — ещё и сама выдача:
 * смена строки поиска может оставить индекс прежним (первый пункт выдачи), а
 * плана, смена которого перезапустила бы watcher, у них нет — и пролистанный
 * вниз список так и оставался бы внизу, с активным пунктом вне видимой зоны.
 * У панели выдача в источники не идёт: её перемеряют на `nextTick`
 * (`syncDropdown`), и прокрутка до замера шла бы по пределу высоты прежнего
 * плана — и сняла бы просьбу раньше, чем новый план её исполнит.
 */
watch(
  [
    plan,
    activeIndex,
    dropdownRef,
    () => (view.value.isSheet || props.embedded ? filteredOptions.value : null),
  ],
  () => {
    if (
      !open.value ||
      (!plan.value && !props.embedded && !view.value.isSheet) ||
      !shouldScrollActive
    ) {
      return;
    }
    // Флаг снимаем только когда пункт нашёлся: разметка активного пункта могла
    // ещё не появиться, и тогда просьба должна дожить до следующего срабатывания.
    if (scrollActiveOptionIntoView(props.embedded ? rootRef.value : dropdownRef.value)) {
      shouldScrollActive = false;
    }
  },
  { flush: 'post' },
);

// Смена вида при открытом списке переносит строку поиска между полем и
// листом — это новый узел, и фокус ставится в него заново.
watch(
  [open, hasSearchInput, () => view.value.isSheet],
  async ([isOpen, hasSearch]) => {
    if (!isOpen || !hasSearch) {
      return;
    }
    focusRequestId += 1;
    const requestId = focusRequestId;
    await nextTick();
    // Закрытие (Escape и т.п.) могло произойти до nextTick — не фокусируем.
    if (requestId !== focusRequestId || !open.value) {
      return;
    }
    // preventScroll обязателен: фокус на поле вне видимой области доскроллил бы
    // до него страницу, а слушатель скролла уже висит и закрыл бы список тем же
    // жестом, которым его открыли (например, при defaultOpen ниже сгиба).
    searchRef.value?.focus({ preventScroll: true });
  },
  { immediate: true },
);

/**
 * Фокус держит сам список (`searchable: false`), и он не выключен: выключенный
 * список, как выключенная строка поиска, вне обхода Tab и без автофокуса.
 */
const listTakesFocus = computed(() => view.value.isListFocusable && !view.value.isDisabled);

const focusList = () => {
  rootRef.value?.querySelector<HTMLElement>('[role="listbox"]')?.focus({ preventScroll: true });
};

// Без строки поиска фокус при монтировании получает сам список — как строка
// поиска у встроенного: стрелки и Enter должны работать сразу, без Tab.
watch(
  [open, listTakesFocus],
  async ([isOpen, focusable]) => {
    if (!isOpen || !focusable) {
      return;
    }
    await nextTick();
    focusList();
  },
  { immediate: true },
);

/** Клавиатура строки поиска — у списка, когда фокус держит он (`searchable: false`). */
const onListKeyDown = (event: KeyboardEvent) => {
  if (listTakesFocus.value) {
    onTriggerKeyDown(event);
  }
};

/**
 * Щелчок по списку, который держит фокус сам, ставит фокус на него: в поповере
 * фокус до того мог стоять на панели, и стрелки до списка не доходили бы.
 * Отмену нажатия делает сам `SelectListbox` — пункт фокус не забирает.
 */
const onListMouseDown = () => {
  if (listTakesFocus.value) {
    focusList();
  }
};

/**
 * Атрибуты списка, который держит фокус сам (встроенный без строки поиска):
 * имя, активный пункт и порядок обхода. Ложатся на корень `SelectListbox`.
 */
const focusableListAttrs = computed(() =>
  view.value.isListFocusable
    ? {
        tabindex: listTakesFocus.value ? 0 : undefined,
        'aria-label': ariaLabel.value ?? props.label,
        'aria-activedescendant': activeOptionId.value,
        'aria-disabled': view.value.isDisabled || undefined,
      }
    : {},
);

/** Метка выбора: `●` у выбранной, `○` у остальных в множественном (ядро). */
const optionMark = (value: string): string =>
  resolveOptionMark(isSelected(value), isMulti.value, props.embedded, view.value.isPicker);

/**
 * Строка поиска одна на оба места — в поле и во встроенном списке. Атрибуты
 * собраны здесь, чтобы разметка не расходилась; обработчики стоят в шаблоне.
 */
const searchInputAttrs = computed(() => ({
  // В листе `id` остаётся у поля-кнопки: подпись и тесты потребителя ищут
  // combobox поля по нему.
  id: view.value.showSheetSearch ? `${id.value}-search` : id.value,
  type: 'text',
  class: view.value.searchClassName,
  disabled: view.value.isDisabled,
  // Плейсхолдер гасят только чипы рядом: у одиночного search выбранное
  // значение уезжает из поля вместе с открытием панели, и без подсказки оно
  // пустое. В листе чипов рядом со строкой нет — они остались в поле.
  placeholder:
    view.value.showChips && !view.value.isSheet && selectedOptions.value.length > 0
      ? ''
      : defaultPlaceholder.value,
  value: searchInputValue.value,
  role: 'combobox',
  // Встроенному подпись не рисуется, но и не теряется: без aria-label она
  // становится именем строки поиска. В листе подпись над полем осталась под
  // затемнением, и строке листа нужно своё имя — то же.
  'aria-label':
    ariaLabel.value ?? (props.embedded || view.value.showSheetSearch ? props.label : undefined),
  'aria-expanded': open.value,
  'aria-controls': listboxId.value,
  'aria-autocomplete': 'list' as const,
  'aria-activedescendant': activeOptionId.value,
  'aria-invalid': hasError.value || undefined,
  'aria-describedby': hasError.value ? errorId.value : undefined,
}));

const optionClass = (option: SelectOption, index: number) =>
  [
    view.value.optionClassName,
    index === activeIndex.value ? view.value.optionActiveClassName : null,
    isSelected(option.value) ? view.value.optionSelectedClassName : null,
    option.disabled ? view.value.optionDisabledClassName : null,
  ]
    .filter(Boolean)
    .join(' ');
</script>

<template>
  <div ref="rootRef" v-bind="rootAttrs">
    <!-- Встроенный: только строка поиска и список, прямо на месте. Поверхность,
         позицию и закрытие даёт контейнер (прототип :1146–1157). -->
    <template v-if="view.isEmbedded">
      <input
        v-if="view.showSearchInput"
        ref="searchRef"
        v-bind="searchInputAttrs"
        @input="onSearchInput"
        @focus="setOpen(true)"
        @keydown="onTriggerKeyDown"
        @click.stop="setOpen(true)"
      />
      <!-- Без строки поиска фокус, имя и клавиатура — у самого списка. -->
      <SelectListbox
        v-bind="focusableListAttrs"
        :listbox-id="listboxId"
        :option-id-prefix="`${id}-option-`"
        :options="filteredOptions"
        :view="view"
        :multiple="isMulti"
        :empty-text="emptyText"
        :option-class="optionClass"
        :is-selected="isSelected"
        :option-mark="optionMark"
        @select="selectOption"
        @keydown="onListKeyDown"
        @mousedown="onListMouseDown"
      >
        <template v-if="$slots['option-icon']" #option-icon="scope">
          <slot name="option-icon" v-bind="scope" />
        </template>
      </SelectListbox>
      <p v-if="showFooter" :class="view.footerClassName" role="status">{{ footer }}</p>
      <!-- @activate не слушаем: у встроенного мышь даёт только :hover (--s2,
           прототип :1151), а рамка --accT остаётся у пункта клавиатуры. Иначе
           она ездила бы за курсором, и наведение от клавиатуры было бы не
           отличить. -->
    </template>

    <template v-else>
      <label
        v-if="label"
        :id="labelId"
        :class="view.labelClassName"
        :for="view.showSearchInput ? id : undefined"
      >
        {{ label }}
      </label>

      <!-- Hit-area для padding/иконки; клавиатура — у nested input[role=combobox]. -->
      <!-- biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: mouse hit-area; keyboard на combobox input -->
      <div
        v-if="view.showSearchInput"
        ref="fieldRef"
        :class="view.fieldClassName"
        @click="onFieldClick"
      >
        <!-- Чипы остаются в поле и с открытой панелью: строка поиска приезжает к
             ним, а не вместо них. -->
        <SelectMultiChips
          v-if="view.showChips && selectedOptions.length > 0"
          :options="selectedOptions"
          :disabled="view.isDisabled"
          :chips-class-name="view.chipsClassName"
          :chips-measure-class-name="view.chipsMeasureClassName"
          :chips-overflow-class-name="view.chipsOverflowClassName"
        />
        <input
          ref="searchRef"
          v-bind="searchInputAttrs"
          @input="onSearchInput"
          @focus="setOpen(true)"
          @keydown="onTriggerKeyDown"
          @click.stop="setOpen(true)"
        />
        <span v-if="view.showChevron" :class="view.iconClassName" aria-hidden="true">
          <template v-if="view.chevronGlyph">{{ view.chevronGlyph }}</template>
          <ArrowIcon v-else :width="24" :height="24" />
        </span>
      </div>
      <!-- Combobox-триггер: div + role (внутри multi — кнопки Chip). Когда
           строка поиска листа ведёт активный пункт сама, aria-activedescendant
           у поля снят: фокус — у неё. -->
      <div
        v-else
        :id="id"
        ref="fieldRef"
        :class="view.fieldClassName"
        role="combobox"
        :tabindex="view.isDisabled ? -1 : 0"
        :aria-label="ariaLabel"
        :aria-labelledby="label ? labelId : undefined"
        aria-haspopup="listbox"
        :aria-expanded="open"
        :aria-controls="listboxId"
        :aria-activedescendant="view.showSheetSearch ? undefined : activeOptionId"
        :aria-invalid="hasError || undefined"
        :aria-describedby="hasError ? errorId : undefined"
        :aria-disabled="view.isDisabled || undefined"
        @click="onFieldClick"
        @keydown="onTriggerKeyDown"
      >
        <template v-if="view.showChips">
          <SelectMultiChips
            v-if="selectedOptions.length > 0"
            :options="selectedOptions"
            :disabled="view.isDisabled"
            :chips-class-name="view.chipsClassName"
            :chips-measure-class-name="view.chipsMeasureClassName"
            :chips-overflow-class-name="view.chipsOverflowClassName"
          />
          <span v-else :class="view.placeholderClassName">{{ defaultPlaceholder }}</span>
        </template>
        <template v-else>
          <template v-if="singleSelected">
            <!-- Значок выбранного перед подписью (TW-13.36): рисунок, имя полю
                 даёт подпись — иначе диктор прочёл бы уровень дважды. -->
            <template v-for="icon in [valueIcon(singleSelected)]" :key="0">
              <span v-if="icon" :class="view.valueIconClassName" aria-hidden="true">
                <VNodes :nodes="icon" />
              </span>
            </template>
            <span
              v-if="singleSelected.swatch"
              :class="view.swatchClassName"
              :style="{ background: singleSelected.swatch }"
              aria-hidden="true"
            />
            <span :class="view.valueClassName">{{ singleSelected.label }}</span>
          </template>
          <span v-else :class="view.placeholderClassName">{{ defaultPlaceholder }}</span>
        </template>
        <!-- Каретка компактного поля — текстовый глиф (прототип :1091), у
             остальных — иконка. -->
        <span v-if="view.showChevron" :class="view.iconClassName" aria-hidden="true">
          <template v-if="view.chevronGlyph">{{ view.chevronGlyph }}</template>
          <ArrowIcon v-else :width="24" :height="24" />
        </span>
      </div>

      <Teleport v-if="portalTarget" :to="portalTarget">
        <!-- Лист снизу на узком экране (ADR-058): слой во весь экран, затемнение
             и поверхность `ActionSheet` — ручка, заголовок (подпись поля),
             строка поиска поисковых вариантов и список. Немодальный, как панель:
             фокус у поля или у строки поиска листа, клавиатура та же; закрывают
             выбор (кроме multi), нажатие на затемнение и Esc. Прокрутка страницы
             лист не закрывает. -->
        <!-- biome-ignore lint/a11y/noStaticElementInteractions: обработчик только гасит смену фокуса, своего действия у слоя нет -->
        <div
          v-if="open && view.isSheet"
          ref="dropdownRef"
          :class="view.sheetLayerClassName"
          @mousedown="onSheetMouseDown"
        >
          <!-- Затемнение — узел без роли. Выход скринридеру на таче — скрытая
               кнопка с подписью `closeLabel` после заголовка (K-09, ADR-061
               решение 7): выбором закрывается не всякий список (multi), а
               затемнения в дереве нет. Нажатие на затемнение, как и на любое
               место листа, фокус с поля или строки поиска не уводит
               (`onSheetMouseDown`). -->
          <div :class="view.sheetBackdropClassName" aria-hidden="true" @click="setOpen(false)" />
          <div :class="view.sheetSurfaceClassName">
            <div :class="sheetView.className">
              <!-- Ручка — кнопка положения (L3-24g): нажатие и протяжку ведёт
                   ядро (`controlSheet`). Фокус с поля и строки поиска нажатие не
                   уводит (`onSheetMouseDown`); Tab с неё закрывает лист, как с
                   выхода. -->
              <button
                type="button"
                :class="sheetHandle.className"
                :aria-expanded="sheetHandle.expanded"
                :aria-label="sheetHandle.label"
                @keydown.tab="setOpen(false)"
              >
                <span :class="sheetHandle.handleClassName" aria-hidden="true" />
              </button>
              <p
                v-if="sheetView.showTitle"
                :id="sheetTitle.namesSheet ? sheetTitleId : undefined"
                :class="sheetView.titleClassName"
                :aria-hidden="sheetTitle.namesSheet ? undefined : true"
              >
                {{ sheetTitle.text }}
              </p>
              <!-- Подписанный выход (K-09): затемнение — узел без роли, и
                   скринридеру на таче лист иначе закрыть нечем. Кнопка скрыта
                   визуально, фокус и строку поиска не уводит (нажатие гасит
                   `onSheetMouseDown`), а на закрытии фокус вернётся на поле.
                   Tab с неё — как с поля: лист немодален и закрывается уходом
                   фокуса, иначе фокус ушёл бы под затемнение открытого листа. -->
              <button
                type="button"
                :class="view.sheetExitClassName"
                :aria-label="closeLabel"
                @click="setOpen(false)"
                @keydown.tab="setOpen(false)"
              >
                <span aria-hidden="true">{{ SHEET_EXIT_GLYPH }}</span>
              </button>
              <div :class="view.sheetContentClassName">
                <input
                  v-if="view.showSheetSearch"
                  ref="searchRef"
                  v-bind="searchInputAttrs"
                  @input="onSearchInput"
                  @focus="setOpen(true)"
                  @keydown="onTriggerKeyDown"
                  @click.stop="setOpen(true)"
                />
                <!-- В листе у списка есть видимый заголовок — подпись поля. Свой
                     заголовок (`sheetTitle`) список не подписывает: имя несёт
                     aria-label, иначе диктор прочёл бы не то, что задумано.
                     @activate не слушаем, как у встроенного: тап на таче шлёт и
                     эмуляцию наведения, и тапнутый пункт multi оставался бы с
                     подложкой --s2 — «залипшая» подсветка, от которой лист
                     отказался (ADR-058). -->
                <SelectListbox
                  :listbox-id="listboxId"
                  :labelledby="sheetTitle.namesSheet ? sheetTitleId : undefined"
                  :aria-label="sheetTitle.namesSheet ? undefined : (ariaLabel ?? label)"
                  :option-id-prefix="`${id}-option-`"
                  :options="filteredOptions"
                  :view="view"
                  :multiple="isMulti"
                  :empty-text="emptyText"
                  :option-class="optionClass"
                  :is-selected="isSelected"
                  :option-mark="optionMark"
                  @select="selectOption"
                >
                  <template v-if="$slots['option-icon']" #option-icon="scope">
                    <slot name="option-icon" v-bind="scope" />
                  </template>
                </SelectListbox>
                <p v-if="showFooter" :class="view.footerClassName" role="status">{{ footer }}</p>
              </div>
            </div>
          </div>
        </div>
        <!-- Панель и listbox — разные узлы. Прокрутка живёт на внутреннем списке:
             скроллбар самой панели не подчиняется её радиусу и торчит за
             скруглённый угол. Роль остаётся на прокручиваемом узле, чтобы listbox
             по-прежнему владел пунктами напрямую. -->
        <div
          v-else-if="open"
          ref="dropdownRef"
          :class="view.dropdownClassName"
          :style="dropdownStyle"
        >
          <SelectListbox
            :listbox-id="listboxId"
            :option-id-prefix="`${id}-option-`"
            :options="filteredOptions"
            :view="view"
            :multiple="isMulti"
            :empty-text="emptyText"
            :option-class="optionClass"
            :is-selected="isSelected"
            :option-mark="optionMark"
            @activate="activeIndex = $event"
            @select="selectOption"
          >
            <template v-if="$slots['option-icon']" #option-icon="scope">
              <slot name="option-icon" v-bind="scope" />
            </template>
          </SelectListbox>
          <p v-if="showFooter" :class="view.footerClassName" role="status">{{ footer }}</p>
        </div>
      </Teleport>
    </template>

    <p v-if="hasError" :id="errorId" :class="view.errorClassName" role="alert">
      {{ error }}
    </p>
  </div>
</template>

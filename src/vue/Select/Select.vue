<script setup lang="ts">
import { ArrowIcon } from '@ambt-app/icons/vue';
import {
  type CSSProperties,
  computed,
  getCurrentInstance,
  nextTick,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  watch,
  watchEffect,
} from 'vue';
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
  resolveSelectPropsWarnings,
  resolveSelectVariant,
  resolveSelectView,
  type SelectDropdownPlan,
  type SelectOption,
  scrollActiveOptionIntoView,
  toggleSelectValue,
} from '../../core';
import type { SelectProps } from './model/types';
import SelectListbox from './SelectListbox.vue';
import SelectMultiChips from './SelectMultiChips.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectProps>(), {
  variant: 'default',
  disabled: false,
  // Иначе Vue Boolean-проп без значения станет `false`.
  open: undefined,
  defaultOpen: false,
  modelValue: undefined,
  defaultValue: undefined,
  searchValue: undefined,
  defaultSearchValue: '',
  filterOptions: undefined,
  emptyText: 'No options',
  embedded: false,
  size: 'default',
});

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

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSelectView({
    variant: variant.value,
    disabled: props.disabled,
    hasError: hasError.value,
    open: open.value,
    className: consumerClass || undefined,
    embedded: props.embedded,
    size: props.size,
  });
});

const defaultPlaceholder = computed(
  () => props.placeholder ?? (isSearch.value ? 'Search...' : 'Select an option'),
);

const filteredOptions = computed(() =>
  getDisplayedSelectOptions(props.options, query.value, {
    variant: variant.value,
    filterOptions: props.filterOptions,
    externalSearch: externalSearch.value,
  }),
);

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

// У Vue `aria-label` — атрибут, а не проп, и типом его не потребовать: без имени
// компактное поле и встроенный список предупреждают в dev-сборке. process.env, а
// не import.meta.env: как у Button, значение подставляет бандлер потребителя.
if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
  watchEffect(() => {
    for (const warning of resolveSelectPropsWarnings({
      variant: props.variant,
      size: props.size,
      embedded: props.embedded,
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
  if (view.value.isDisabled) {
    return;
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
      if (!open.value) {
        setOpen(true);
      } else {
        moveActive(1);
        shouldScrollActive = true;
      }
      break;
    case 'ArrowUp':
      event.preventDefault();
      if (!open.value) {
        setOpen(true);
      } else {
        moveActive(-1);
        shouldScrollActive = true;
      }
      break;
    case 'Enter':
    case ' ':
      // В search-input пробел — символ ввода, не выбор опции.
      if (view.value.showSearchInput && event.key === ' ') {
        break;
      }
      event.preventDefault();
      if (!open.value) {
        setOpen(true);
      } else {
        const activeOption = filteredOptions.value[activeIndex.value];
        if (activeIndex.value >= 0 && activeOption) {
          selectOption(activeOption.value);
        }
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
// закрываем и мы. Прокрутка внутри самой панели наверх не всплывает.
const onDocumentScroll = (event: Event) => {
  if (!open.value || dropdownRef.value?.contains(event.target as Node)) {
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
    // контекстами, а размеры панели от этого не меняются.
    raiseSelectDropdown(list);
    // Компактное поле уже любого пункта: его панель растёт до самого широкого.
    plan.value = measureSelectDropdown(field, list, { fitContent: view.value.isCompact });
  }
};

const onWindowResize = () => measure();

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

watch([open, filteredOptions, () => props.embedded], syncDropdown, { immediate: true });

// Повтор после монтирования нужен ровно для `defaultOpen`: immediate-проход
// отрабатывает ещё в setup, где поля в документе нет, и цель вырождается в
// `body`. Здесь ссылка на поле уже есть — Teleport переносит панель в найденный
// `<dialog>` тем же кадром. На обычном открытии по клику поле смонтировано
// заранее, watcher считает цель сразу и переносить нечего.
onMounted(syncDropdown);

// Синхронизация activeIndex при open / смене фильтра / value (parity с React).
watch(
  [open, filteredOptions, value, variant, () => props.embedded],
  ([isOpen]) => {
    if (!isOpen) {
      syncedOpen = false;
      return;
    }
    const restart = !syncedOpen || syncedQuery !== query.value;
    activeIndex.value = resolveSelectActiveIndex({
      options: filteredOptions.value,
      variant: variant.value,
      value: value.value,
      embedded: props.embedded,
      current: activeIndex.value,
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
    if (restart && filteredOptions.value.length > 0) {
      shouldScrollActive = true;
    }
    syncedOpen = true;
    syncedQuery = query.value;
  },
  { immediate: true },
);

/**
 * Прокрутка к активному пункту зависит и от плана: до него у панели нет
 * max-height, список не ограничен, и «пункт уже виден» верно для любого пункта.
 * `flush: 'post'` — чтобы класс активного пункта уже стоял в разметке.
 * Встроенному плана ждать незачем: предел высоты у его списка задан в стилях,
 * а прокручивается он внутри корня.
 */
watch(
  [plan, activeIndex],
  () => {
    if (!open.value || (!plan.value && !props.embedded) || !shouldScrollActive) {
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

watch(
  open,
  async (isOpen) => {
    if (!isOpen || !view.value.showSearchInput) {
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

/** Метка выбора: `●` у выбранной, `○` у остальных в множественном (ядро). */
const optionMark = (value: string): string =>
  resolveOptionMark(isSelected(value), isMulti.value, props.embedded);

/**
 * Строка поиска одна на оба места — в поле и во встроенном списке. Атрибуты
 * собраны здесь, чтобы разметка не расходилась; обработчики стоят в шаблоне.
 */
const searchInputAttrs = computed(() => ({
  id: id.value,
  type: 'text',
  class: view.value.searchClassName,
  disabled: view.value.isDisabled,
  // Плейсхолдер гасят только чипы: у одиночного search выбранное значение
  // уезжает из поля вместе с открытием панели, и без подсказки оно пустое.
  placeholder:
    view.value.showChips && selectedOptions.value.length > 0 ? '' : defaultPlaceholder.value,
  value: searchInputValue.value,
  role: 'combobox',
  // Встроенному подпись не рисуется, но и не теряется: без aria-label она
  // становится именем строки поиска.
  'aria-label': ariaLabel.value ?? (props.embedded ? props.label : undefined),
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
        ref="searchRef"
        v-bind="searchInputAttrs"
        @input="onSearchInput"
        @focus="setOpen(true)"
        @keydown="onTriggerKeyDown"
        @click.stop="setOpen(true)"
      />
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
        @select="selectOption"
      />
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
      <!-- Combobox-триггер: div + role (внутри multi — кнопки Chip). -->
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
        :aria-activedescendant="activeOptionId"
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
        <!-- Панель и listbox — разные узлы. Прокрутка живёт на внутреннем списке:
             скроллбар самой панели не подчиняется её радиусу и торчит за
             скруглённый угол. Роль остаётся на прокручиваемом узле, чтобы listbox
             по-прежнему владел пунктами напрямую. -->
        <div v-if="open" ref="dropdownRef" :class="view.dropdownClassName" :style="dropdownStyle">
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
          />
        </div>
      </Teleport>
    </template>

    <p v-if="hasError" :id="errorId" :class="view.errorClassName" role="alert">
      {{ error }}
    </p>
  </div>
</template>

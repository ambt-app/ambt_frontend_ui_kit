<script setup lang="ts">
import { ArrowIcon, SearchIcon } from '@ambt-app/icons/vue';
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
  resolveSelectDropdownTarget,
  resolveSelectView,
  type SelectDropdownPlan,
  type SelectOption,
  scrollActiveOptionIntoView,
  toggleSelectValue,
} from '../../core';
import Checkbox from '../Checkbox/Checkbox.vue';
import type { SelectProps } from './model/types';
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
  props.defaultValue ?? (isSelectMultiVariant(props.variant) ? [] : undefined),
);
// Инвалидирует отложенный focus после nextTick (Escape/close не должен reopen через @focus).
let focusRequestId = 0;

const id = computed(() => props.id ?? generatedId);
const listboxId = computed(() => `${id.value}-listbox`);
const errorId = computed(() => `${id.value}-error`);
const labelId = computed(() => `${id.value}-label`);

const isMulti = computed(() => isSelectMultiVariant(props.variant));
const isSearch = computed(() => isSelectSearchVariant(props.variant));

const isValueControlled = computed(() => props.modelValue !== undefined);
const isOpenControlled = computed(() => props.open !== undefined);
const isSearchControlled = computed(() => props.searchValue !== undefined);
// Подписка на update:searchValue без controlled prop — async-режим, как onSearchChange в React.
const hasSearchListener = computed(() => {
  const vnodeProps = instance?.vnode.props;
  return Boolean(vnodeProps?.['onUpdate:searchValue']);
});
const externalSearch = computed(() => isSearchControlled.value || hasSearchListener.value);

const value = computed(() =>
  normalizeSelectValue(
    props.variant,
    isValueControlled.value ? props.modelValue : uncontrolledValue.value,
  ),
);

const open = computed(() =>
  isOpenControlled.value ? Boolean(props.open) : uncontrolledOpen.value,
);

const query = computed(() =>
  isSearchControlled.value ? (props.searchValue ?? '') : uncontrolledSearch.value,
);

const hasError = computed(() => Boolean(props.error));

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSelectView({
    variant: props.variant,
    disabled: props.disabled,
    hasError: hasError.value,
    open: open.value,
    className: consumerClass || undefined,
  });
});

const defaultPlaceholder = computed(
  () => props.placeholder ?? (isSearch.value ? 'Search...' : 'Select an option'),
);

const filteredOptions = computed(() =>
  getDisplayedSelectOptions(props.options, query.value, {
    variant: props.variant,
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

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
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
  const next = toggleSelectValue(props.variant, value.value, optionValue);
  setValue(next);
  if (!isMulti.value) {
    setOpen(false);
    // setOpen уже сбрасывает search при закрытии.
  }
};

const removeValue = (optionValue: string) => {
  if (!isMulti.value || view.value.isDisabled) {
    return;
  }
  const current = (normalizeSelectValue(props.variant, value.value) as string[]) ?? [];
  setValue(current.filter((item) => item !== optionValue));
};

const isSelected = (optionValue: string) =>
  isSelectOptionSelected(props.variant, value.value, optionValue);

/**
 * Просьба довести активный пункт до видимой зоны. Флаг, а не watcher по
 * activeIndex: наведение мышью тоже меняет индекс, а прыжок списка под
 * неподвижным курсором раздражает — при наведении пункт и так виден.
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
      if (open.value) {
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
    plan.value = measureSelectDropdown(field, list);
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

const onDocumentKeyDown = (event: KeyboardEvent) => {
  if (!open.value) {
    return;
  }
  if (event.key === 'Escape') {
    setOpen(false);
  }
};

// Закрытие по outside/Escape только пока open (parity с React).
// immediate: defaultOpen=true должен повесить слушатели на mount.
watch(
  open,
  (isOpen, _prev, onCleanup) => {
    if (!isOpen) {
      return;
    }
    document.addEventListener('mousedown', onOutsidePointerDown);
    document.addEventListener('keydown', onDocumentKeyDown);
    window.addEventListener('scroll', onDocumentScroll, true);
    window.addEventListener('resize', onWindowResize);
    onCleanup(() => {
      document.removeEventListener('mousedown', onOutsidePointerDown);
      document.removeEventListener('keydown', onDocumentKeyDown);
      window.removeEventListener('scroll', onDocumentScroll, true);
      window.removeEventListener('resize', onWindowResize);
    });
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onOutsidePointerDown);
  document.removeEventListener('keydown', onDocumentKeyDown);
  window.removeEventListener('scroll', onDocumentScroll, true);
  window.removeEventListener('resize', onWindowResize);
});

// Координаты панели пересчитываются и при открытии, и при смене состава списка:
// от числа пунктов зависит и высота, и то, хватает ли места снизу.
const syncDropdown = async () => {
  if (!open.value) {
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

watch([open, filteredOptions], syncDropdown, { immediate: true });

// Повтор после монтирования нужен ровно для `defaultOpen`: immediate-проход
// отрабатывает ещё в setup, где поля в документе нет, и цель вырождается в
// `body`. Здесь ссылка на поле уже есть — Teleport переносит панель в найденный
// `<dialog>` тем же кадром. На обычном открытии по клику поле смонтировано
// заранее, watcher считает цель сразу и переносить нечего.
onMounted(syncDropdown);

// Синхронизация activeIndex при open / смене фильтра / value (parity с React).
watch(
  [open, filteredOptions, value, () => props.variant],
  ([isOpen]) => {
    if (!isOpen) {
      syncedOpen = false;
      return;
    }
    const selectedIdx = filteredOptions.value.findIndex((option) =>
      isSelectOptionSelected(props.variant, value.value, option.value),
    );
    activeIndex.value = selectedIdx >= 0 ? selectedIdx : filteredOptions.value.length > 0 ? 0 : -1;
    // Прокрутку просим только на открытии и смене строки поиска: там пункт
    // может лежать далеко внизу, а панель всегда открывается в начале списка.
    // На смене value просить нельзя — в multi выбор не закрывает панель,
    // activeIndex уезжает на первый выбранный, и список прыгал бы к нему
    // из-под курсора, подставляя под следующий клик чужой пункт.
    //
    // Сравнение по строке, а не по идентичности `filteredOptions`: потребитель
    // вправе передавать инлайновый массив `options`, и тогда каждый рендер
    // родителя выглядел бы как смена фильтра — тот самый прыжок в multi.
    if ((!syncedOpen || syncedQuery !== query.value) && filteredOptions.value.length > 0) {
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
 */
watch(
  [plan, activeIndex],
  () => {
    if (!open.value || !plan.value || !shouldScrollActive) {
      return;
    }
    // Флаг снимаем только когда пункт нашёлся: разметка активного пункта могла
    // ещё не появиться, и тогда просьба должна дожить до следующего срабатывания.
    if (scrollActiveOptionIntoView(dropdownRef.value)) {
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

const optionClass = (option: SelectOption, index: number) =>
  [
    view.value.optionClassName,
    index === activeIndex.value ? view.value.optionActiveClassName : null,
    isSelected(option.value) && !isMulti.value ? view.value.optionSelectedClassName : null,
    option.disabled ? view.value.optionDisabledClassName : null,
  ]
    .filter(Boolean)
    .join(' ');
</script>

<template>
  <div ref="rootRef" v-bind="rootAttrs">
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
      <input
        :id="id"
        ref="searchRef"
        type="text"
        :class="view.searchClassName"
        :disabled="view.isDisabled"
        :placeholder="defaultPlaceholder"
        :value="searchInputValue"
        role="combobox"
        :aria-expanded="open"
        :aria-controls="listboxId"
        aria-autocomplete="list"
        :aria-activedescendant="activeOptionId"
        :aria-invalid="hasError || undefined"
        :aria-describedby="hasError ? errorId : undefined"
        @input="onSearchInput"
        @focus="setOpen(true)"
        @keydown="onTriggerKeyDown"
        @click.stop="setOpen(true)"
      />
      <span v-if="view.showSearchIcon" :class="view.iconClassName" aria-hidden="true">
        <SearchIcon :width="20" :height="20" />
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
          @remove="removeValue"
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
      <span v-if="view.showChevron" :class="view.iconClassName" aria-hidden="true">
        <ArrowIcon :width="24" :height="24" />
      </span>
      <span v-else-if="view.showSearchIcon" :class="view.iconClassName" aria-hidden="true">
        <SearchIcon :width="20" :height="20" />
      </span>
    </div>

    <Teleport v-if="portalTarget" :to="portalTarget">
      <!-- Панель и listbox — разные узлы. Прокрутка живёт на внутреннем списке:
           скроллбар самой панели не подчиняется её радиусу и торчит за
           скруглённый угол. Роль остаётся на прокручиваемом узле, чтобы listbox
           по-прежнему владел пунктами напрямую. -->
      <div v-if="open" ref="dropdownRef" :class="view.dropdownClassName" :style="dropdownStyle">
        <div
          :id="listboxId"
          :class="view.listClassName"
          role="listbox"
          :aria-multiselectable="isMulti || undefined"
        >
          <!-- role=status: анонс пустого результата для screen reader (listbox без option). -->
          <div v-if="filteredOptions.length === 0" :class="view.emptyClassName" role="status">
            {{ emptyText }}
          </div>
          <template v-else>
            <div
              v-for="(option, index) in filteredOptions"
              :id="`${id}-option-${option.value}`"
              :key="option.value"
              role="option"
              tabindex="-1"
              :aria-selected="isSelected(option.value)"
              :aria-disabled="option.disabled || undefined"
              :class="optionClass(option, index)"
              @mouseenter="activeIndex = index"
              @click.stop="selectOption(option.value)"
              @keydown.enter.prevent="selectOption(option.value)"
              @keydown.space.prevent="selectOption(option.value)"
            >
              <span
                v-if="option.swatch"
                :class="view.swatchClassName"
                :style="{ background: option.swatch }"
                aria-hidden="true"
              />
              <!-- У multi выбор показывает Checkbox — метка `●` была бы вторым
                   индикатором того же самого; пояснение под подписью остаётся. -->
              <span :class="view.optionTextClassName">
                <Checkbox
                  v-if="isMulti"
                  :label="option.label"
                  :checked="isSelected(option.value)"
                  :disabled="option.disabled || view.isDisabled"
                  presentation
                />
                <span v-else :class="view.optionLabelClassName">{{ option.label }}</span>
                <span v-if="option.hint" :class="view.optionHintClassName">{{ option.hint }}</span>
              </span>
              <span
                v-if="view.showSelectedMark && isSelected(option.value)"
                :class="view.optionMarkClassName"
                aria-hidden="true"
              >
                ●
              </span>
            </div>
          </template>
        </div>
      </div>
    </Teleport>

    <p v-if="hasError" :id="errorId" :class="view.errorClassName" role="alert">
      {{ error }}
    </p>
  </div>
</template>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  type FunctionalComponent,
  h,
  Text,
  useSlots,
  type VNode,
  type VNodeArrayChildren,
} from 'vue';
import {
  resolveSelectionSlotView,
  resolveSelectOptionHintClassName,
  resolveSelectOptionLabelClassName,
  type SelectOption,
  type SelectView,
} from '../../core';
import Avatar from '../Avatar/Avatar.vue';

/**
 * Listbox селекта. Один и тот же — в панели телепорта у отдельного селекта и
 * на месте у встроенного. Состояние (активный пункт, выбор) держит `Select`,
 * здесь только разметка и события пунктов.
 */
const props = defineProps<{
  listboxId: string;
  /**
   * `id` видимого заголовка списка — у листа это подпись поля (ADR-058). У
   * панели и встроенного списка заголовка нет: имя несёт combobox.
   */
  labelledby?: string;
  /** Префикс `id` пункта: к нему приписывается `option.value`. */
  optionIdPrefix: string;
  options: SelectOption[];
  view: SelectView;
  multiple: boolean;
  emptyText: string;
  optionClass: (option: SelectOption, index: number) => string;
  isSelected: (value: string) => boolean;
  optionMark: (value: string) => string;
}>();

const emit = defineEmits<{
  activate: [index: number];
  select: [value: string];
}>();

defineSlots<{
  /** Иконка 16 строки пикера (`optionStyle: 'picker'`) — пробрасывается из `Select`. */
  'option-icon'?: (scope: { option: SelectOption }) => VNode[];
}>();

const slots = useSlots();

/**
 * Есть ли в отрисованном слоте что показать. `<TypeIcon v-if="option.type" />`
 * у пункта без типа («Без эпика») даёт узел-комментарий, и пустой слот 16 с
 * зазором 6 сдвинул бы подпись этого пункта правее соседей — в кадре K-17 она
 * стоит у точки.
 */
const isRenderable = (nodes: VNodeArrayChildren): boolean =>
  nodes.some((node) => {
    if (node == null || typeof node === 'boolean') {
      return false;
    }
    if (typeof node === 'string' || typeof node === 'number') {
      return String(node).trim() !== '';
    }
    if (Array.isArray(node)) {
      return isRenderable(node);
    }
    if (node.type === Comment) {
      return false;
    }
    if (node.type === Text) {
      return String(node.children ?? '').trim() !== '';
    }
    if (node.type === Fragment && Array.isArray(node.children)) {
      return isRenderable(node.children as VNodeArrayChildren);
    }
    return true;
  });

/**
 * Узлы иконки пункта или `null`. Слот зовётся в рендере, а не в `computed`:
 * объект слотов нереактивен (довод у `PopupItem`).
 */
const optionIcon = (option: SelectOption): VNode[] | null => {
  if (!props.view.isPicker) {
    return null;
  }
  const nodes = slots['option-icon']?.({ option });
  return nodes && isRenderable(nodes) ? nodes : null;
};

/** `id` пояснения строки пикера — на него ссылается описание пункта. */
const hintId = (option: SelectOption): string | undefined =>
  props.view.isPicker && option.hint ? `${props.optionIdPrefix}${option.value}-hint` : undefined;

/** Рендер уже собранных узлов — тот же приём, что у `Table`. */
const VNodes: FunctionalComponent<{ nodes: VNode[] }> = ({ nodes }) => nodes;

/**
 * Текст подписи: у строки пикера с ключом — ключ, пробел нулевой ширины и
 * название. Рендер-функцией, а не шаблоном: перенос строки между узлами шаблона
 * Vue сводит к пробелу, и в подписи их стало бы два.
 */
const OptionLabel: FunctionalComponent<{ option: SelectOption }> = ({ option }) =>
  props.view.isPicker && option.keyLabel
    ? [
        h('span', { class: props.view.optionKeyClassName }, [
          option.keyLabel,
          h('span', { class: props.view.optionKeyGapClassName }, ' '),
        ]),
        option.label,
      ]
    : option.label;
</script>

<template>
  <!-- mousedown.prevent: фокус остаётся на combobox. Щелчок по пункту (или по
       «пусто») иначе уводил его на div пункта или на body — и набор, стрелки,
       Enter и Esc переставали доходить до списка. Сам click отменой не гасится. -->
  <div
    :id="listboxId"
    :class="view.listClassName"
    role="listbox"
    :aria-labelledby="labelledby"
    :aria-multiselectable="multiple || undefined"
    @mousedown.prevent
  >
    <!-- role=status: анонс пустого результата для screen reader (listbox без option). -->
    <div v-if="options.length === 0" :class="view.emptyClassName" role="status">
      {{ emptyText }}
    </div>
    <template v-else>
      <template v-for="(option, index) in options" :key="option.value">
        <!-- Отбивка группы строки пикера — узел без роли перед пунктом: в listbox
           владеть можно только пунктами и группами. -->
        <div
          v-if="view.isPicker && option.separatorBefore"
          :class="view.optionSeparatorClassName"
          aria-hidden="true"
        />
        <!-- Пояснение строки пикера — описание пункта, а не часть имени: в листе
           второй строки нет вовсе, и причину или последствие читает только
           скринридер (ADR-061, «Открытые вопросы»). Ссылкой на узел пояснения,
           а не `aria-description`: тот поддержан не везде, а прямо указанный
           узел описание берёт и скрытым (`aria-hidden`, `display: none` в
           листе) — тот же приём, что у `PopupItem`. -->
        <div
          :id="`${optionIdPrefix}${option.value}`"
          role="option"
          tabindex="-1"
          :aria-selected="isSelected(option.value)"
          :aria-disabled="option.disabled || undefined"
          :aria-describedby="hintId(option)"
          :class="optionClass(option, index)"
          @mouseenter="emit('activate', index)"
          @click.stop="emit('select', option.value)"
          @keydown.enter.prevent="emit('select', option.value)"
          @keydown.space.prevent="emit('select', option.value)"
        >
          <!-- Строка пикера: точка выбранного слева и иконка потребителя (K-17). -->
          <template v-if="view.isPicker">
            <span
              v-for="selection in [resolveSelectionSlotView(isSelected(option.value))]"
              :key="0"
              :class="selection.slotClassName"
              aria-hidden="true"
            >
              <span v-if="selection.showDot" :class="selection.dotClassName" />
            </span>
            <template v-for="icon in [optionIcon(option)]" :key="0">
              <span v-if="icon" :class="view.optionIconClassName">
                <VNodes :nodes="icon" />
              </span>
            </template>
          </template>
          <!-- Инициалы дублируют подпись — скринридеру хватает её. Плашка 20
             (9px) — Avatar кита (прототип :1152, :492). -->
          <Avatar v-if="option.initials" :size="20" aria-hidden="true">
            {{ option.initials }}
          </Avatar>
          <span
            v-if="option.swatch"
            :class="view.swatchClassName"
            :style="{ background: option.swatch }"
            aria-hidden="true"
          />
          <span :class="view.optionTextClassName">
            <span :class="resolveSelectOptionLabelClassName(option)">
              <OptionLabel :option="option" />
            </span>
            <!-- У строки пикера пояснение — описание пункта (`aria-describedby`). -->
            <span
              v-if="option.hint"
              :id="hintId(option)"
              :class="resolveSelectOptionHintClassName(option, view.isPicker)"
              :aria-hidden="view.isPicker || undefined"
              >{{ option.hint }}</span
            >
          </span>
          <span v-if="option.meta" :class="view.optionMetaClassName">{{ option.meta }}</span>
          <!-- Индикатор один и справа: у множественного выбора полый кружок
             означает «не выбрано», заполненный — «выбрано». Состояние для
             скринридера несёт `aria-selected` на самой опции. -->
          <span
            v-if="optionMark(option.value)"
            :class="view.optionMarkClassName"
            aria-hidden="true"
          >
            {{ optionMark(option.value) }}
          </span>
        </div>
      </template>
    </template>
  </div>
</template>
